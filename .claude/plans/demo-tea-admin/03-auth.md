# 03 — Phase 3: Auth

## Nguyên tắc: 2 lớp phòng thủ, không lớp nào đủ một mình

| Lớp | File | Vai trò | Được phép làm gì |
|---|---|---|---|
| 1 | `proxy.ts` | Redirect UX | **CHỈ** verify JWT trong cookie. **Tuyệt đối không query DB** |
| 2 | `requireAdmin()` | Ranh giới bảo mật **thật** | Query DB, check `is_active`, check password đã đổi |

Lý do phải có lớp 2: Server Action có thể bị POST trực tiếp bằng curl, bỏ qua hoàn toàn `proxy.ts`. Và
docs Next (`02-guides/authentication.md`) nói rõ proxy chạy cả trên prefetch → không được đụng DB ở đó.

## `admin_users`

```ts
email             varchar(255) notNull unique,   // app layer luôn lowercase + trim trước khi ghi
passwordHash      text notNull,
name              varchar(160) notNull default "Admin",
isActive          boolean notNull default true,
failedLoginCount  integer notNull default 0,     // throttle
lockedUntil       timestamp withTimezone,
lastLoginAt       timestamp withTimezone,
/** tăng khi đổi mật khẩu -> vô hiệu mọi JWT đã phát trước đó */
passwordChangedAt timestamp withTimezone notNull defaultNow(),
```

## `lib/auth/password.ts` — bcryptjs cost 11

```ts
import { compare, hash } from "bcryptjs";
const COST = 11;

/** Hash của 1 string ngẫu nhiên — dùng để cân bằng timing khi email không tồn tại. */
export const DUMMY_HASH = "$2a$11$C6UzMDM.H6dfI/f/IKcEe.rnvJqvTfvWSt/Ye5ObTLNJDHUxbCyOO";

export function hashPassword(plain: string): Promise<string> { return hash(plain, COST); }
export function verifyPassword(plain: string, hashed: string): Promise<boolean> {
  return compare(plain, hashed);
}
```

Cost 11 ≈ 120–200ms CPU pure-JS trên Netlify function — chấp nhận được cho path chỉ dùng khi login, và
kiêm luôn throttle thô. **Không lên 13+** (bcrypt pure-JS chậm hơn native 3–5×).
**Không bao giờ gọi `hashPassword`/`verifyPassword` trong loop hay trên hot path.**

## `lib/auth/session.ts` — jose

```ts
export const SESSION_COOKIE = "demotea_admin_session";
const MAX_AGE_SECONDS = 60 * 60 * 12;   // 12h
const ISSUER = "demotea";
const AUDIENCE = "demotea-admin";

export type SessionPayload = {
  sub: string;    // admin_users.id dạng string
  email: string;
  pwc: number;    // passwordChangedAt epoch giây — để từ chối token phát trước khi đổi mật khẩu
};
```

- `secret()` đọc `AUTH_SECRET`, **throw nếu < 32 ký tự** với message tiếng Việt.
- `signSession()`: HS256, `setIssuedAt`, `setIssuer`, `setAudience`, `setExpirationTime`.
- **`verifySessionToken(token)`**: pure — không `cookies()`, không DB → **an toàn để gọi từ `proxy.ts`**.
  Verify kèm `{ issuer, audience, algorithms: ["HS256"] }`, `catch` → trả `null`.
- `createSessionCookie(payload)`: `httpOnly: true`, `secure: NODE_ENV === "production"`,
  **`sameSite: "lax"`**, `path: "/"`, `maxAge`.
- `destroySessionCookie()`.

**`sameSite: "lax"` là cố ý**, không phải sơ suất: `"strict"` làm mất cookie trong luồng redirect
`?next=` ở một số browser. Server Actions của Next có sẵn kiểm tra Origin/Host → đó mới là lớp chống
CSRF thật, nên `lax` là đủ.

## `lib/auth/dal.ts`

```ts
export const getCurrentAdmin = cache(async (): Promise<CurrentAdmin | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await verifySessionToken(token);
  if (!session) return null;

  const [user] = await db.select({...}).from(adminUsers)
    .where(eq(adminUsers.id, Number(session.sub))).limit(1);

  if (!user || !user.isActive) return null;
  // mật khẩu đã đổi sau khi token này được phát -> buộc login lại ở mọi nơi
  if (Math.floor(user.passwordChangedAt.getTime() / 1000) > session.pwc) return null;

  return { id: user.id, email: user.email, name: user.name };
});

export async function requireAdmin(nextPath?: string): Promise<CurrentAdmin> {
  const admin = await getCurrentAdmin();
  if (!admin) redirect(nextPath ? `/admin/login?next=${encodeURIComponent(nextPath)}` : "/admin/login");
  return admin;
}
```

React `cache()` → 1 DB hit mỗi render pass dù 5 component cùng gọi.

## `proxy.ts` (root) — KHÔNG phải `middleware.ts`

```ts
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // Login page phải reachable khi chưa login, nếu không -> vòng lặp redirect
  if (pathname === "/admin/login") {
    const ok = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);
    return ok ? NextResponse.redirect(new URL("/admin", request.url)) : withNoIndex(NextResponse.next());
  }

  // Optimistic check: chỉ signature + expiry. KHÔNG DB.
  const session = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!session) {
    const url = new URL("/admin/login", request.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  return withNoIndex(NextResponse.next());
}

/** X-Robots-Tag là cách duy nhất phủ được cả response không phải HTML và cả redirect. */
function withNoIndex(res: NextResponse) {
  res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  return res;
}

export const config = { matcher: ["/admin", "/admin/:path*", "/api/admin/:path*"] };
```

⚠️ **`matcher` bắt buộc phải scope.** Không có matcher thì proxy chạy cho **mọi** request kể cả
`_next/static` → CSS của admin bị 302 về login. Matcher hiện tại đã cover cả `/admin` trần và
`/admin/:path*`.

⚠️ `bcryptjs` **không bao giờ** được import vào `proxy.ts`. Chỉ `jose`.

## Login — Server Action, Node runtime

`lib/validations/auth.ts` (dùng chung client + server):
```ts
export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Email không hợp lệ")),
  password: z.string().min(1, "Vui lòng nhập mật khẩu"),
  next: z.string().optional(),
});
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Vui lòng nhập mật khẩu hiện tại"),
  newPassword: z.string().min(10, "Mật khẩu mới cần tối thiểu 10 ký tự"),
  confirmPassword: z.string(),
}).refine((v) => v.newPassword === v.confirmPassword, {
  path: ["confirmPassword"], message: "Mật khẩu xác nhận không khớp",
});
```
> zod trong repo là v4 → dùng `z.email()`, **không** `z.string().email()` (form hiện tại đang dùng dạng
> deprecated, sửa luôn khi refactor).

`app/admin/login/actions.ts` — thứ tự bắt buộc:
1. `loginSchema.safeParse` → lỗi thì trả `fieldErrors`
2. Tìm user theo email
3. **LUÔN chạy đúng 1 lần `verifyPassword(password, user?.passwordHash ?? DUMMY_HASH)`** — để timing
   không tiết lộ email có tồn tại hay không
4. `!user || !user.isActive` → message chung `"Email hoặc mật khẩu không đúng."`
5. `lockedUntil > now` → message "tạm bị khoá … thử lại sau 15 phút"
6. Sai mật khẩu → `failedLoginCount++`, đủ 5 lần thì `lockedUntil = now + 15 phút`
7. Đúng → reset counter, `lastLoginAt`, `createSessionCookie({ sub, email, pwc })`
8. `redirect(safeNext(next))` — **ngoài mọi try/catch**

```ts
/** Chỉ cho path same-origin dưới /admin. */
function safeNext(next?: string): string {
  if (!next || !next.startsWith("/admin") || next.startsWith("//")) return "/admin";
  if (next.startsWith("/admin/login")) return "/admin";
  return next;
}
```

Message lỗi **luôn chung chung** (không "email không tồn tại" vs "mật khẩu sai").

## Rate limit

Counter trong DB trên `admin_users` (`failed_login_count` + `locked_until`) — không cần bảng thêm, không
cần Redis, và chỉ có 1 account. **Đừng bỏ qua, nó ~10 dòng.**

Hạn chế đã biết: per-account chứ không per-IP → **ai biết email admin có thể chủ động khoá tài khoản
15 phút/lần (DoS-by-lockout)**. Chấp nhận, đã ghi ở `08` mục #8. Nếu thành vấn đề thật: thêm Netlify
edge rate limiting cho `/admin/login`, hoặc bảng `login_attempts(ip, at)`.

## CSRF

Server Actions POST same-origin và Next validate `Origin` vs `Host` mỗi lần invoke — đó là lớp chống
CSRF. Cần 1 config để check không false-negative sau proxy của Netlify:

```ts
// next.config.ts
serverActions: {
  allowedOrigins: ["*.netlify.app" /* + custom domain khi có */],
}
```
Nếu thiếu, login trên deploy preview fail với lỗi mờ mịt trong khi production chạy bình thường.

## Login page & đổi mật khẩu

- `app/admin/login/page.tsx` — server component, đọc `searchParams.next`, render `<LoginForm next={next} />`.
  `LoginForm` là `"use client"` + RHF + `zodResolver(loginSchema)` + `useTransition`, map `fieldErrors`
  về `form.setError`. Export `metadata = { robots: { index: false, follow: false } }`.
- `app/admin/(protected)/tai-khoan/` — đổi mật khẩu: verify `currentPassword` → ghi `passwordHash` mới
  **và** `passwordChangedAt: new Date()` → **re-issue cookie** bằng `createSessionCookie` với `pwc` mới
  → session hiện tại sống tiếp, mọi session khác chết.

## Seed admin đầu tiên

`scripts/seed-admin.ts` đọc `ADMIN_EMAIL`/`ADMIN_PASSWORD` từ `.env`, hash rồi upsert. Idempotent →
kiêm luôn escape hatch reset mật khẩu khi quên. `ADMIN_PASSWORD` **chỉ sống ở `.env` local**, không set
trên Netlify (không có gì trong app deployed đọc nó).

## Test tay bắt buộc

- [ ] `/admin` chưa login → redirect `/admin/login?next=/admin`
- [ ] Sai mật khẩu 5 lần → khoá, lần 6 báo bị khoá (kể cả nhập đúng)
- [ ] Login đúng → vào `/admin`; login từ `/admin/tin-tuc` → sau login về đúng `/admin/tin-tuc`
- [ ] `next=https://evil.com` hoặc `next=//evil.com` → về `/admin`, không redirect ra ngoài
- [ ] Đã login mà vào `/admin/login` → redirect `/admin`
- [ ] Đổi mật khẩu → session hiện tại còn sống; dùng cookie cũ đã lưu (curl) → bị từ chối
- [ ] Logout → back button không vào lại được
- [ ] `curl -X POST` trực tiếp vào 1 Server Action admin khi chưa login → bị chặn bởi `requireAdmin()`
- [ ] `curl -I /admin` → có header `X-Robots-Tag: noindex`
