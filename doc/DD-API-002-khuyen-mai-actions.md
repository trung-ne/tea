# DD-API-002 — Server Actions quản lý khuyến mãi

| | |
|---|---|
| **Mã DD** | DD-API-002 |
| **Loại** | Server Action — `app/admin/(protected)/khuyen-mai/actions.ts` |
| **Đường dẫn / tên hàm** | `createPromotionAction`, `updatePromotionAction`, `deletePromotionAction` |
| **Version / Ngày** | 1.0 · 2026-08-01 |
| **Truy vết** | `04-admin-crud.md` mục "Khuyến mãi" |
| **Trạng thái** | Draft |

## Liên kết bộ 3
| Tầng | File |
|---|---|
| FE | `doc/DD-ADM-002-FE-quan-ly-khuyen-mai.md` |
| **API (file này)** | Contract, validate, luồng, bảo mật |
| BE | `doc/DD-BE-002-khuyen-mai-data.md` |

## 0. Open Question — Không có

## 1. Mục tiêu & phạm vi

**Mục tiêu**: Nhận dữ liệu form khuyến mãi, validate (đặc biệt cặp ngày), ghi DB, làm mới cache ở
**nhiều route cùng lúc**, điều hướng về list.

**NGOÀI phạm vi**: đọc dữ liệu public (`getActivePromotions` v.v. — xem `DD-BE-002`, không phải action).

## 2. Hợp đồng interface

### 2.1 Request — `FormData` qua `useTransition`

**`createPromotionAction(_prev, formData)`** / **`updatePromotionAction(id, _prev, formData)`**

| Field | Kiểu thô | Map sang | Bắt buộc |
|---|---|---|---|
| `title` | string | `title` | Có |
| `badgeText` | string | `badgeText` | Không |
| `description` | string | `description` | Không |
| `imageUrl` | string | `imageUrl` | Không |
| `linkUrl` | string | `linkUrl` | Không |
| `startsAt` | `"YYYY-MM-DD"` hoặc rỗng | `startsAt` | Không |
| `endsAt` | `"YYYY-MM-DD"` hoặc rỗng | `endsAt` | Không |
| `showOnHome` | `"true"/"false"` | coerce boolean | Không |
| `showOnProducts` | `"true"/"false"` | coerce boolean | Không |
| `published` | `"true"/"false"` | coerce boolean | Không |
| `slug` | string | `slug` | Không |

**`deletePromotionAction(id)`** — chỉ `id` bind sẵn.

### 2.2 Response — `ActionState` (giống mẫu `DD-API-001`)

| Kết quả | `ActionState` |
|---|---|
| Validate fail | `{ ok:false, fieldErrors }` |
| Lỗi DB | `{ ok:false, message: "Không lưu được khuyến mãi. Vui lòng thử lại." }` |
| Thành công | `redirect("/admin/khuyen-mai?created=<slug>"\|"?updated=<slug>"\|"?deleted=1")` |

## 3. Validate — `VAL`

| Mã | Field | Bắt buộc | Kiểu/độ dài | Rule | Message | Enforce |
|---|---|---|---|---|---|---|
| VAL01 | `title` | Có | 5–200 | trim | `Tiêu đề tối thiểu 5 ký tự` | client+server |
| VAL02 | `badgeText` | Không | ≤60 | | `Text badge tối đa 60 ký tự` | client+server |
| VAL03 | `linkUrl` | Không | — | URL hoặc bắt đầu `/`, hoặc `""` | `Link không hợp lệ` | client+server |
| VAL04 | `startsAt`/`endsAt` | Không | — | `^\d{4}-\d{2}-\d{2}$` nếu có | `Ngày không hợp lệ (YYYY-MM-DD)` | client+server |
| VAL05 | `endsAt >= startsAt` | — | — | chỉ check khi **cả 2** có giá trị | `Ngày kết thúc phải sau ngày bắt đầu` | client+server |
| VAL06 | `slug` | Không | ≤120 | rỗng → sinh từ `title` | `Slug chỉ gồm chữ thường, số và dấu gạch ngang` | client+server |

```ts
// lib/validations/promotion.ts
export const promotionFormSchema = z.object({
  title: z.string().trim().min(5, "Tiêu đề tối thiểu 5 ký tự").max(200),
  badgeText: z.string().trim().max(60, "Text badge tối đa 60 ký tự").optional().or(z.literal("")),
  description: z.string().optional().or(z.literal("")),
  imageUrl: z.string().trim().url().optional().or(z.literal("")),
  linkUrl: z.string().trim().refine((v) => v === "" || v.startsWith("/") || /^https?:\/\//.test(v), {
    message: "Link không hợp lệ",
  }).optional().or(z.literal("")),
  startsAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày không hợp lệ (YYYY-MM-DD)").optional().or(z.literal("")),
  endsAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày không hợp lệ (YYYY-MM-DD)").optional().or(z.literal("")),
  showOnHome: z.coerce.boolean().default(true),
  showOnProducts: z.coerce.boolean().default(false),
  published: z.coerce.boolean().default(true),
  slug: z.string().trim().regex(/^[a-z0-9-]*$/, "Slug chỉ gồm chữ thường, số và dấu gạch ngang").max(120).optional().or(z.literal("")),
}).refine((v) => !v.startsAt || !v.endsAt || v.endsAt >= v.startsAt, {
  message: "Ngày kết thúc phải sau ngày bắt đầu", path: ["endsAt"],
});
```
**Giá trị biên**: `title` 4/5/200/201 ký tự; `badgeText` 59/60/61; `endsAt === startsAt` (PASS, biên
đúng — khuyến mãi 1 ngày hợp lệ); `endsAt = startsAt - 1 ngày` (FAIL).

## 4. Luồng xử lý — `FLW`

| Mã | Bước | Nếu fail thì |
|---|---|---|
| FLW01 | `await requireAdmin()` | Redirect login |
| FLW02 | `promotionFormSchema.safeParse(raw)` (bao gồm check `endsAt >= startsAt`) | Trả `fieldErrors` |
| FLW03 | `uniqueSlug()` | — (luôn thành công) |
| FLW04 | `INSERT`/`UPDATE promotions` | Catch → `{ ok:false, message }` |
| FLW05 | `revalidatePromotions()` | — |
| FLW06 | `redirect(...)` | — (ngoài try/catch) |

```mermaid
flowchart TD
  A[Submit] --> B{safeParse pass? bao gồm endsAt>=startsAt}
  B -->|Không| C[fieldErrors]
  B -->|Có| D[requireAdmin]
  D --> E[uniqueSlug]
  E --> F[INSERT/UPDATE promotions]
  F -->|Lỗi| G[ok:false, message]
  F -->|OK| H["revalidatePromotions() - xem DD-BE-002"]
  H --> I[redirect]
```

### 4.1 Tính chất giao dịch
| Câu hỏi | Trả lời |
|---|---|
| Nhiều thao tác ghi? | Không — 1 câu `INSERT`/`UPDATE` duy nhất |
| Idempotent? | `update`/`delete` có (theo `id`); `create` không |

## 5. Truy cập DB — tham chiếu

| Mã | Action | Hàm BE |
|---|---|---|
| — | `createPromotionAction`/`updatePromotionAction` | `DD-BE-002-DB10`/`DB11` |
| — | `deletePromotionAction` | `DD-BE-002-DB12` |

## 6. Cache & revalidation — tham chiếu

| Mã | Nội dung |
|---|---|
| CAC01 | Có — ảnh hưởng **nhiều route cùng lúc** (trang chủ, `/khuyen-mai`, 3 route sản phẩm) |
| CAC02 | Gọi `revalidatePromotions()` — định nghĩa đầy đủ (6 `revalidatePath`) ở `DD-BE-002-CAC01`. **Đây là hàm revalidate lan rộng nhất dự án — kiểm kỹ khi code, đừng copy thiếu dòng nào.** |

## 7. Bảo mật — `SEC`

| Mã | Nội dung | Cách xử lý |
|---|---|---|
| SEC01 | Xác thực | `requireAdmin()` dòng đầu cả 3 action |
| SEC02 | CSRF | Server Action mặc định (Origin/Host check) |
| SEC03 | `linkUrl` injection | Chặn scheme nguy hiểm (`javascript:`) bằng regex chỉ cho `/` hoặc `http(s)://` — xem VAL03 |

## 8. Xử lý lỗi — `ERR`

| Mã | Điều kiện | Response | Log |
|---|---|---|---|
| ERR01 | `slug` không tồn tại/hết hạn (public, không thuộc action mà thuộc page) | `notFound()` ở `app/(public)/khuyen-mai/[slug]/page.tsx` | không |
| ERR02 | DB lỗi khi lưu | `{ ok:false, message: "Không lưu được khuyến mãi. Vui lòng thử lại." }` | `console.error(error)` |
| ERR03 | `endsAt < startsAt` | `{ ok:false, fieldErrors: { endsAt: [...] } }` | không |
| ERR04 | Chưa đăng nhập | Redirect | không |

## 9. Phi chức năng — `NFR`

| Mã | Tiêu chí | Ngưỡng |
|---|---|---|
| NFR01 | Thời gian phản hồi action | < 500ms p95 (1 round-trip, không có variant phức tạp như sản phẩm) |

## 10. Test hook / lệnh verify

```bash
curl -i -X POST http://localhost:3000/admin/khuyen-mai/moi   # chưa login -> phải bị chặn
```

## 11. Rủi ro đã biết liên quan

| # | Rủi ro | Xử lý |
|---|---|---|
| 28 | `CURRENT_DATE` + cache trễ | Chấp nhận (xem `DD-BE-002`) |
| 29 | `revalidatePromotions()` dễ thiếu path | Test case kiểm đủ 3 nơi hiển thị (`TC-ADM-002`) |
