# 00 — Tổng quan

## Context: vì sao làm việc này

Site hiện tại là **marketing site tĩnh hoàn toàn**: toàn bộ nội dung nằm trong `data/*.ts`, không có DB,
không có `app/api/`, không có auth, 3 form (`ContactForm`/`QuoteForm`/`ConsultationForm`) chỉ
`console.log()` rồi hiện panel "đã gửi", và SEO chỉ có `title` (không có description, sitemap, robots,
JSON-LD, OG image).

Hai hệ quả nghiêm trọng:
- **Mọi thay đổi nội dung phải sửa code + deploy** — người không biết code không thể thêm 1 bài viết.
- **Mọi lead khách gửi đều bị mất** — form không lưu đi đâu cả, chỉ log ra console của browser.

## Mục tiêu

1. DB thật (Neon Postgres) làm nguồn duy nhất cho tin tức / sản phẩm / cửa hàng / Q&A / khuyến mãi.
2. Khu `/admin` phải đăng nhập (`proxy.ts` chặn), CRUD đầy đủ 6 nhóm nội dung (thêm khuyến mãi so với
   plan gốc), **upload được ảnh thật**, sản phẩm có **giá theo nhiều size** (L/XL).
3. Form khách gửi → lưu DB **và** đẩy sang Netlify Forms để Netlify tự gửi email; có màn hình danh sách
   yêu cầu liên hệ trong admin.
4. SEO đầy đủ: metadata/canonical/OG, sitemap, robots, JSON-LD, OG image, trang 404.

## Kiến trúc: 1 ứng dụng Next.js duy nhất

**Không tách backend riêng.** Next.js chính là backend: RSC query DB trực tiếp, Server Actions cho
mutation, Route Handler cho 2 việc đặc biệt (`/api/leads`, `/api/admin/upload` + `/api/media/[key]`).

```
Browser (client)                     │  Server (Netlify Function — đây LÀ backend)
─────────────────────────────────────┼──────────────────────────────────────────────
"use client":                        │  RSC (mặc định): page/layout → gọi lib/queries/* → DB
  HeaderClient, 4 form, modal,       │  Server Actions ("use server"): CRUD admin
  GSAP/framer-motion, ImageField     │  Route Handlers: /api/leads, /api/admin/upload, /api/media/[key]
                                     │  proxy.ts: chặn /admin/* trước khi render
                                     │  lib/db, lib/auth, lib/queries, lib/storage (server-only)
                                     ↓
                                     │  Neon Postgres (HTTPS)  +  Netlify Blobs (ảnh)
```

Client **không bao giờ** nói chuyện trực tiếp với DB. `DATABASE_URL`/`AUTH_SECRET` chỉ tồn tại phía
server, không lọt vào bundle.

Đã cân nhắc và **loại bỏ** phương án tách BE riêng (Nest/Express + Next chỉ gọi API) — lý do đầy đủ ở
`08-rui-ro-va-follow-up.md`. Tóm tắt: không giải quyết được vấn đề thực tế nào mà thêm CORS, mất RSC
query trực tiếp, phải tự làm lại ISR bằng webhook, nhân đôi type, thêm 1 service phải trả tiền.

**Đường lui đã chuẩn bị sẵn**: toàn bộ truy cập DB đi qua `lib/queries/*`, không page/component nào
query Drizzle trực tiếp. Nếu sau này thật cần tách BE, chỉ đổi ruột các hàm trong `lib/queries/*` từ
`db.select(...)` thành `fetch(BE_URL)` — call site không đổi.

## Thương hiệu thật: Oolong Gia Gia

Người dùng đã cung cấp ảnh menu + biển hiệu + poster. Chốt:
- Tên: **`Oolong Gia Gia`** (gọi tắt "Gia Gia"). Tên **thuần ASCII** → tin tốt cho OG image
  (xem rủi ro #37: font tiếng Việt cho `ImageResponse` chưa cần gấp, nhưng tagline vẫn có thể có dấu).
- Màu: **xanh dương đậm** chủ đạo, điểm nhấn **cam** + **vàng gold**, mascot **cyan**.
  Bảng token đầy đủ ở `CLAUDE.md` mục "Nhận diện thương hiệu Oolong Gia Gia".
  ⚠️ Hex là **ước lượng từ ảnh**, chưa phải brand guideline chính thức.
- Palette cũ (xanh lá `#1B9C4B` của placeholder "Demo Tea") **không còn dùng**.

**Bước 0 của triển khai = rebrand** (làm trước mọi thứ khác, để không phải sửa 2 lần):
| File | Sửa gì |
|---|---|
| `config/brand.ts` | `name`, `tagline`, `email`, `website`, `url`, `logo.mark` ("GG"?), `hotline`, `address`, `social` |
| `app/globals.css` | Toàn bộ khối `:root` brand token (11 biến, có thêm `--brand-accent`, `--brand-secondary` mới) + `@theme inline` map thêm 2 biến mới |
| `data/news.ts` | Slug danh mục `tin-demo-tea` → `tin-oolong-gia-gia` (và `name`) |
| `.claude/hooks/check-invariants.mjs` | `BRAND_NAMES` đã có sẵn cả 2 tên — không cần sửa |
| `design/*.html` | 9 file mock tĩnh, **không nằm trong build** — sửa sau hoặc bỏ |

Sau rebrand chạy: `grep -rn "Demo Tea" app components lib data` → phải rỗng.

## Quyết định đã chốt (không re-litigate)

| Hạng mục | Quyết định |
|---|---|
| DB | **Neon Postgres + Drizzle ORM** (`@neondatabase/serverless` HTTP driver, 1 biến `DATABASE_URL`) |
| Auth | Bảng `admin_users` + bcrypt hash + JWT (jose) trong httpOnly cookie + `proxy.ts` chặn `/admin/*`; đổi mật khẩu từ UI |
| Nguồn dữ liệu public | **DB là nguồn duy nhất**, ISR + cache tag, admin sửa → `revalidateTag`/`revalidatePath` |
| Q&A | Entity `faqs` do admin quản lý + trang public mới `/hoi-dap` (Accordion) + block FAQ trên `/nhuong-quyen` |
| Form nhượng quyền | **Tách `FranchiseForm` riêng** (tỉnh/thành, mô hình, ngân sách, diện tích) |
| Phạm vi CRUD | **6 nhóm**: products(+cat, **+ variants nhiều size**), news(+cat), stores, faqs(+cat), **promotions**, contact_submissions. `data/about.ts` và `data/franchise.ts` **giữ static** |
| Giá sản phẩm | **`product_variants`** — bảng riêng (không phải 2 cột), vì menu thật có 3 dạng giá khác nhau (L+XL / chỉ L / không size). Xem `01-db-schema.md` mục 2.1 |
| Khuyến mãi | Entity **`promotions`** có CRUD đầy đủ + trang public `/khuyen-mai` — vì "MUA 5 TẶNG 1" và các chương trình đổi liên tục, không thể hard-code. Xem `01-db-schema.md` mục 2.2 |
| Upload ảnh | **Netlify Blobs** qua storage adapter, có adapter filesystem cho local dev |
| Xoá nội dung | **Soft delete** (`deleted_at`) cho 4 entity nội dung chính |
| Backend | **Không tách riêng** — 1 Next.js app |

## Phát hiện đã verify (KHÔNG phải phỏng đoán — đừng làm lại theo kiến thức cũ)

### 1. Next 16 đã đổi `middleware.ts` → `proxy.ts`
Nguồn: `node_modules/next/dist/docs/01-app/02-guides/upgrading/version-16.md:625-650` và
`node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md`.
- File tên `proxy.ts` ở root, **export tên `proxy`** (không phải `middleware`).
- **Runtime là `nodejs` và KHÔNG config được** — `export const runtime = "edge"` trong `proxy.ts` là lỗi.
  Mọi lời khuyên kiểu "phải dùng thư viện auth edge-safe" không áp dụng.
- Config flag cũng đổi tên: `skipMiddlewareUrlNormalize` → `skipProxyUrlNormalize`.

### 2. Netlify Forms không tự nhận form của Next App Router
Nguồn: [opennext.js.org/netlify/forms](https://opennext.js.org/netlify/forms),
[docs.netlify.com/manage/forms/setup](https://docs.netlify.com/manage/forms/setup/).
- Netlify parse **HTML tĩnh lúc deploy**; page Next không bao giờ được ghi ra dạng HTML tĩnh.
- Cách chính thức: khai form trong **`public/__forms.html`** (`hidden`, `data-netlify="true"`), client
  POST **urlencoded** tới **`/__forms.html`** (không phải `/`).
- **React `<form>` KHÔNG được mang attribute `data-netlify`** — adapter Netlify sẽ **fail build**.
- Netlify chỉ nhận đúng field name đã khai trong `__forms.html`; thêm field mới ở React mà không sửa
  file này → giá trị bị **âm thầm bỏ**.

### 3. Netlify Blobs KHÔNG có public URL
Nguồn: [Netlify KB](https://www.netlify.com/knowledge-base/netlify-blobs-vs-vercel-blob/) — "Netlify
Blobs has no public URL, so serving a file to a browser always requires a function to read the entry
and return it."
- → Bắt buộc có route `app/api/media/[key]/route.ts` để stream ảnh ra. Chi tiết ở `04b`.
- `getStore()` **phải gọi trong request handler**, không phải module scope → nếu không sẽ
  `MissingBlobsEnvironmentError` ([netlify/blobs#175](https://github.com/netlify/blobs/issues/175)).
- **`next dev` thuần cũng throw** (không có `NETLIFY_BLOBS_CONTEXT`) → bắt buộc có adapter local.
- Giới hạn payload function: **buffered 6MB, binary base64 → hiệu dụng ~4.5MB**
  ([docs](https://docs.netlify.com/build/functions/configuration/)) → cap upload phía client ~4MB.
- `next/image` với path same-origin `/api/media/...` **KHÔNG cần** `images.remotePatterns`
  (`node_modules/next/dist/docs/01-app/03-api-reference/02-components/image.md:65-71`).

### 4. Ba component là blocker cứng khi chuyển sang DB
- **`components/home/ScrollShowcase.tsx`** — là `"use client"` nhưng gọi `getFeaturedProducts()` ở
  **module scope**. Không sửa trước thì build fail với lỗi trỏ vào `lib/db`, không trỏ vào nguyên nhân thật.
- **`components/layout/Header.tsx`** — là `"use client"` nhưng import `PRODUCT_CATEGORIES` và
  `NEWS_CATEGORIES`. Client component không await được → phải tách server/client.
- **`components/shared/NewsCard.tsx`** — resolve tên danh mục bằng cách tìm trong `NEWS_CATEGORIES`.
  Không async được → giải bằng cách JOIN sẵn `categoryName` ở query layer.

### 5. Caching — dùng `unstable_cache`, KHÔNG bật `cacheComponents`
Nguồn: docs Next local (`unstable_cache.md`, `use-cache.md`, `cacheComponents.md`, `08-caching.md`).
- `unstable_cache` bị đánh dấu deprecated trong Next 16 nhưng **vẫn hoạt động** ở 16.2.12.
- `"use cache"` cần platform cấp `cacheHandlers` (**số nhiều**) mới bền; Netlify hiện chỉ chắc có
  `cacheHandler` (số ít, cho ISR/`unstable_cache`). Không có `cacheHandlers` thì `"use cache"` suy biến
  thành "query lại DB mỗi request" — đúng 3 trang dynamic ta quan tâm.
- Bật `cacheComponents: true` còn **bật PPR mặc định cho cả 11 route** và buộc refactor `<Suspense>` cho
  4 page đọc `searchParams`, kèm rủi ro GSAP/Lenis phải xử lý content stream vào sau khi mount.
- → Phase 1 dùng `unstable_cache` + `revalidateTag`. Migrate sang Cache Components là 1 PR riêng, sau.

## Dependencies

```bash
npm i drizzle-orm @neondatabase/serverless bcryptjs jose @netlify/blobs
npm i -D drizzle-kit tsx schema-dts
npx shadcn@latest add form table sonner alert-dialog dropdown-menu checkbox switch popover command skeleton
```

- Dùng **npm** nhất quán. Repo hiện có cả `package-lock.json` (mới hơn) và `pnpm-lock.yaml` +
  `pnpm-workspace.yaml` → 2 lockfile lệch nhau khiến Netlify có thể cài cây phụ thuộc khác local.
  **Nên xoá `pnpm-lock.yaml` + `pnpm-workspace.yaml`** — hỏi người dùng trước khi xoá.
- `bcryptjs@3` tự ship types → **không** cài `@types/bcryptjs` (package đó giờ là stub, làm vỡ type).
- Chọn `bcryptjs` (pure JS, cost 11) thay vì `@node-rs/argon2`: argon2 là native binary, cần
  `serverExternalPackages` và đúng optional dep cho platform build của Netlify (`linux-x64-gnu`) trong
  khi dev trên `win32-x64` → nguồn kinh điển của "chạy local ổn, 500 trên prod" cho 1 form login.
- `schema-dts` là **devDependency types-only** (0 byte runtime) → thoả rule "không `any`" tốt hơn nhiều
  so với tự viết ~200 dòng interface cho Organization/Product/NewsArticle/BreadcrumbList/FAQPage.

## Env

`.env.example` (lưu ý `.gitignore` đang có `.env*` → phải thêm dòng `!.env.example`):

```dotenv
# ---- Database (Neon Postgres) ----
# Pooled connection string từ Neon dashboard. Dùng cho cả app runtime và drizzle-kit.
DATABASE_URL="postgresql://USER:PASS@ep-xxx-pooler.REGION.aws.neon.tech/neondb?sslmode=require"

# ---- Admin session ----
# Khoá ký JWT HS256, tối thiểu 32 ký tự.
# Tạo: node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
AUTH_SECRET=""

# ---- Bootstrap admin đầu tiên (CHỈ LOCAL — không set trên Netlify) ----
# Chỉ được đọc bởi `npm run db:seed:admin`.
ADMIN_EMAIL="admin@demotea.vn"
ADMIN_PASSWORD=""

# ---- SEO ----
# Chỉ set cho deploy preview; production để trống để canonical luôn = BRAND.url
NEXT_PUBLIC_SITE_URL=""
```

| Biến | Set ở đâu |
|---|---|
| `DATABASE_URL` | Netlify UI, scope **Builds + Functions** (vì `generateStaticParams` query DB lúc build) + `.env` local |
| `AUTH_SECRET` | Netlify UI, scope Builds + Functions + `.env` local |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | **Chỉ `.env` local** — không có gì trong app deployed đọc chúng |
| `NEXT_PUBLIC_SITE_URL` | Netlify UI, chỉ deploy preview |
| `NEXT_PUBLIC_NETLIFY_FORMS_ENABLED` | `netlify.toml` build env = `"true"`; không set local → dev no-op |
| `SEO_INDEXABLE` | `netlify.toml` theo context: production `"true"`, preview/branch `"false"` |
| `NETLIFY_NEXT_VERIFY_FORMS` | **Không set** — giữ safety check của adapter |
| `SITE_RECAPTCHA_KEY/SECRET` | **Không set** — reCAPTCHA không dùng được với pattern `__forms.html` |

## npm scripts cần thêm

```json
"db:generate":   "drizzle-kit generate",
"db:migrate":    "drizzle-kit migrate",
"db:push":       "drizzle-kit push",
"db:studio":     "drizzle-kit studio",
"db:seed":       "tsx scripts/seed.ts",
"db:seed:admin": "tsx scripts/seed-admin.ts"
```

Dùng `tsx` (không phải `node --experimental-strip-types`) vì script seed import theo alias `@/...` mà
Node's native stripper không resolve `tsconfig.paths`. `drizzle.config.ts` dùng
`process.loadEnvFile?.(".env")` nên không cần thêm `dotenv`.
