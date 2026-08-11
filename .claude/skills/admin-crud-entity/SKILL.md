---
name: admin-crud-entity
description: Use when building or changing anything inside the Demo Tea admin area — a new CRUD screen, a list/form page under app/admin/, a Server Action, login/session/permission code, or the submissions screen. Triggers on "thêm màn hình admin", "CRUD", "quản trị", "server action", "form admin", "DataTable", "đăng nhập admin", "requireAdmin", or any edit under app/admin/, components/admin/, lib/auth/, lib/actions/, proxy.ts.
---

# Admin CRUD & Server Actions — Demo Tea

Đọc `.claude/plans/demo-tea-admin/04-admin-crud.md` (và `03-auth.md` nếu đụng auth) trước khi bắt đầu.

**Trước khi code màn hình/entity nào — dùng skill `code-from-dd`**, nó tự tìm bộ DD (FE+API+BE) và test
case tương ứng. Bộ có sẵn: sản phẩm (`DD-ADM-001-FE` + `DD-API-001` + `DD-BE-001`), khuyến mãi
(`DD-ADM-002-FE` + `DD-API-002` + `DD-BE-002`). Code phải khớp **từng mã mục**, không tự suy diễn lại
validate/luồng/cache. Chưa có DD cho entity mới → dùng skill `detail-design` viết bộ 3 trước.

## 5 quy tắc BẤT BIẾN của mọi Server Action

Vi phạm bất kỳ điều nào là **bug bảo mật hoặc bug dữ liệu**, không phải vấn đề style.

```ts
"use server";

export async function createThingAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();                      // (1) DÒNG ĐẦU TIÊN. Luôn luôn. Không ngoại lệ.

  const parsed = thingFormSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {                     // (2) validate LẠI ở server — client chỉ là UX
    return { ok: false, message: "Vui lòng kiểm tra lại các trường được đánh dấu.",
             fieldErrors: parsed.error.flatten().fieldErrors };
  }

  try {
    const slug = await uniqueThingSlug(parsed.data.slug?.trim() || slugify(parsed.data.name));
    await db.insert(things).values({ ...parsed.data, slug });
  } catch (error) {
    console.error("[createThingAction]", error);   // (3) log error object, KHÔNG log payload (PII)
    return { ok: false, message: "Không lưu được. Vui lòng thử lại." };
  }

  revalidateThings();                        // (4) BẮT BUỘC — quên là bug số 1 của dự án
  redirect("/admin/things?created=1");       // (5) NGOÀI try/catch — redirect hoạt động bằng throw
}
```

1. **`requireAdmin()` đầu tiên.** Layout **không** phải ranh giới bảo mật: nó không đảm bảo chạy lại khi
   client-side navigate trong cùng route group, và Server Action có thể bị POST trực tiếp bằng curl.
2. **Validate lại bằng zod ở server.**
3. **`console.error(error)` — không `console.error(error, values)`.** Form khách chứa PII.
4. **Gọi `revalidate*()` trong `lib/cache.ts`.** Không có nó thì admin lưu xong mà trang public vẫn cũ.
5. **`redirect()`/`notFound()` ngoài `try/catch`.** Trong `try` sẽ bị `catch` nuốt → báo lỗi giả trong
   khi thực ra đã lưu thành công.

## Quy trình thêm 1 màn hình CRUD entity

Làm theo đúng thứ tự này; mỗi entity là 1 commit.

1. **`lib/validations/<entity>.ts`** — zod schema dùng chung client/server.
   - **Chỉ import `zod`** (+ data static nếu cần enum). **Không bao giờ import `lib/db`** — client
     component phải import được file này.
   - Dùng `z.coerce.number()` / `z.coerce.boolean()` vì server parse từ `FormData` (toàn string).
   - zod v4: `z.email()`, `z.uuid()` — **không** `z.string().email()`.
   - Message lỗi **tiếng Việt**.

2. **`lib/queries/admin/<entity>.ts`** — `listX()` (JOIN sẵn tên quan hệ) + `getXById(id)`.
   Không cache. Không filter `published`. Vẫn filter `notDeleted`.

3. **`app/admin/(protected)/<slug-viet>/actions.ts`** — create/update/delete theo template trên.
   - Delete = **soft delete**: `db.update(t).set({ deletedAt: new Date() })`.
   - Delete category (không soft delete) → pre-check `count` con để có message đẹp
     ("Không thể xoá danh mục đang có 8 bài viết") **và** giữ `catch` làm backstop.

4. **List page** — server component.
   - `DataTable` với `columns` khai báo rõ ràng
   - Filter qua `searchParams` (không client state)
   - `RowActions` (link "Sửa" + `DeleteConfirm` với action đã `.bind(null, row.id)`)
   - Empty state tiếng Việt
   - Toast thành công: đọc `searchParams.created`/`updated` (action đã redirect nên không toast được
     từ action)

5. **Form component** — `"use client"`, RHF + `zodResolver`, dùng field wrapper có sẵn trong
   `components/admin/` (`TextField`, `TextareaField`, `NumberField`, `SelectField`, `SwitchField`,
   `SlugField`, `ImageField`, `ProvinceCombobox`). **Đừng viết `<FormField>` tay lặp lại 8 dòng/input.**

6. **`lib/cache.ts`** — thêm/kiểm hàm `revalidateXxx()` đã tồn tại và được gọi.

7. **Test**: tạo → sửa → soft delete, mỗi bước kiểm trang public tương ứng đã cập nhật.

## Route `[id]` — `params` là Promise

```ts
const { id } = await params;
const numericId = Number(id);
if (!Number.isInteger(numericId) || numericId <= 0) notFound();
```

## Tái dùng, không viết lại

Trước khi viết component mới, kiểm `components/admin/` — building block đã có:
`AdminShell`, `AdminSidebar`, `DataTable`, `RowActions`, `DeleteConfirm`, `StatusBadge`, `FormShell`,
`SubmitButton`, `TextField`/`TextareaField`/`NumberField`/`SelectField`/`SwitchField`, `SlugField`,
`ProvinceCombobox`, `ImageField`.

Thiếu component shadcn thì `npx shadcn add <name>`, **không tự viết**.
**Không thêm `@tanstack/react-table`** — 6–30 dòng/entity, server-render + `searchParams` là đủ.

## Nếu đụng auth (`lib/auth/*`, `proxy.ts`)

Đọc `03-auth.md`. Điểm dễ sai:
- `proxy.ts` **chỉ** verify JWT từ cookie. **Tuyệt đối không query DB** (proxy chạy cả trên prefetch).
- **Không import `bcryptjs` vào `proxy.ts`** — chỉ `jose`.
- `matcher` phải scope (`["/admin", "/admin/:path*", "/api/admin/:path*"]`) — không có matcher thì
  proxy chạy cho mọi request kể cả `_next/static` → CSS admin bị 302 về login.
- `/admin/login` phải được miễn **bên trong** hàm, nếu không → vòng lặp redirect.
- Redirect sau login phải qua `safeNext()` — chỉ cho path bắt đầu `/admin`, chặn `//evil.com`.
- Message lỗi login **luôn chung chung** ("Email hoặc mật khẩu không đúng") — không tiết lộ email có
  tồn tại hay không. Và **luôn chạy đúng 1 lần bcrypt compare** (dùng `DUMMY_HASH` khi không có user)
  để timing không tiết lộ.

## Trước khi báo xong

- [ ] `npx tsc --noEmit` + `npm run lint` xanh
- [ ] `requireAdmin()` có ở **mọi** action mới (grep lại)
- [ ] Hàm `revalidate*()` được gọi ở **mọi** action mutation
- [ ] Không `redirect()` nào nằm trong `try`
- [ ] Không `console.log`; `console.error` không log payload
- [ ] Trang public tương ứng cập nhật sau khi sửa trong admin
- [ ] Mọi text UI là tiếng Việt
- [ ] `PROGRESS.md` đã tick
