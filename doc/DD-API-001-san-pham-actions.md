# DD-API-001 — Server Actions quản lý sản phẩm

| | |
|---|---|
| **Mã DD** | DD-API-001 |
| **Loại** | Server Action (`"use server"`) — `app/admin/(protected)/san-pham/actions.ts` |
| **Đường dẫn / tên hàm** | `createProductAction`, `updateProductAction`, `deleteProductAction` |
| **Version / Ngày** | 1.0 · 2026-08-01 |
| **Truy vết** | `04-admin-crud.md` mục "Sản phẩm + variants" |
| **Trạng thái** | Draft |

## Liên kết bộ 3
| Tầng | File |
|---|---|
| FE | `doc/DD-ADM-001-FE-quan-ly-san-pham.md` |
| **API (file này)** | Contract, validate, luồng, bảo mật |
| BE | `doc/DD-BE-001-san-pham-data.md` |

## 0. Open Question — Không có (đã chốt ở FE DD)

## 1. Mục tiêu & phạm vi

**Mục tiêu**: Nhận dữ liệu form sản phẩm (kể cả mảng giá theo size), validate, ghi DB, làm mới cache,
điều hướng về list.

**Vì sao là Server Action**: CRUD admin nội bộ, không cần browser gọi tiếp sang dịch vụ thứ 3 — đúng
mặc định của dự án (Route Handler chỉ dành cho `/api/leads`, `/api/admin/upload`, `/api/media`).

**NGOÀI phạm vi**: upload ảnh (đã có `/api/admin/upload` riêng, xem `04b-upload-anh.md`); sắp xếp lại
`sort_order` hàng loạt.

## 2. Hợp đồng interface

### 2.1 Request — cả 3 action đều nhận `FormData` từ `useTransition` (không phải `fetch` JSON)

**`createProductAction(_prev: ActionState, formData: FormData)`** /
**`updateProductAction(id: number, _prev: ActionState, formData: FormData)`**

| Field trong `FormData` | Kiểu string thô | Map sang | Bắt buộc |
|---|---|---|---|
| `name` | string | `name` | Có |
| `nameEn` | string | `nameEn` | Không |
| `slug` | string | `slug` | Không |
| `categoryId` | string số | `categoryId` (coerce number) | Có |
| `shortDescription` | string | `shortDescription` | Không |
| `description` | string | `description` | Không |
| `imageUrl` | string (URL) | `imageUrl` | Không |
| `featured` | `"true"`/`"false"` | `featured` (coerce boolean) | Không |
| `isHot` | `"true"`/`"false"` | `isHot` (coerce boolean) | Không |
| `published` | `"true"`/`"false"` | `published` (coerce boolean) | Không |
| **`variants`** | **JSON string** `[{sizeLabel, price}, ...]` | `variants` (parse trước khi validate) | Có, ≥1 phần tử |

**`deleteProductAction(id: number)`** — không nhận FormData, chỉ `id` đã bind sẵn từ FE
(`.bind(null, row.id)`).

### 2.2 Response — `ActionState`

```ts
type ActionState = { ok: boolean; message?: string; fieldErrors?: Record<string, string[] | undefined> };
```

| Kết quả | `ActionState` | Hành vi kèm theo |
|---|---|---|
| Validate fail | `{ ok:false, fieldErrors }` | Không redirect, FE map lỗi vào từng field |
| Lỗi DB | `{ ok:false, message: "Không lưu được sản phẩm. Vui lòng thử lại." }` | Không redirect |
| Thành công | *(không trả về — action `redirect()`)* | `redirect("/admin/san-pham?created=<slug>")` (create) hoặc `?updated=<slug>` (update) hoặc `?deleted=1` (delete) |

## 3. Validate — `VAL`

| Mã | Field | Bắt buộc | Kiểu/độ dài | Rule | Message | Enforce |
|---|---|---|---|---|---|---|
| VAL01 | `name` | Có | 2–200 | trim | `Vui lòng nhập tên sản phẩm` | client+server |
| VAL02 | `nameEn` | Không | ≤200 | | | client+server |
| VAL03 | `slug` | Không | ≤120 | `^[a-z0-9-]*$`; rỗng → sinh từ `name` | `Slug chỉ gồm chữ thường, số và dấu gạch ngang` | client+server |
| VAL04 | `categoryId` | Có | int>0 | phải tồn tại và **không phải** `san-pham-noi-bat` (pseudo-category, xem `01-db-schema.md`) | `Vui lòng chọn danh mục` | client+server |
| VAL05 | `shortDescription` | Không | ≤500 | | | client+server |
| VAL06 | `variants` | Có | 1–10 phần tử | | `Cần ít nhất 1 mức giá` | client+server |
| VAL07 | `variants[].sizeLabel` | Không | ≤20 | `""` hợp lệ = không size | | client+server |
| VAL08 | `variants[].price` | Có | 0–100.000.000 | int | `Giá không hợp lệ` | client+server |
| VAL09 | `variants` không trùng `sizeLabel` | — | — | `Set` size == length mảng | `Size bị trùng` | client+server |
| VAL10 | `imageUrl` | Không | — | URL hoặc `""` | `URL ảnh không hợp lệ` | client+server |

Schema tại `lib/validations/product.ts` (chỉ import `zod`, không import `lib/db`):
```ts
const variantSchema = z.object({
  sizeLabel: z.string().trim().max(20).default(""),
  price: z.coerce.number().int().min(0).max(100_000_000),
});
export const productFormSchema = z.object({
  name: z.string().trim().min(2, "Vui lòng nhập tên sản phẩm").max(200),
  nameEn: z.string().trim().max(200).optional().or(z.literal("")),
  slug: z.string().trim().regex(/^[a-z0-9-]*$/, "Slug chỉ gồm chữ thường, số và dấu gạch ngang").max(120).optional().or(z.literal("")),
  categoryId: z.coerce.number().int().positive("Vui lòng chọn danh mục"),
  shortDescription: z.string().trim().max(500).optional().or(z.literal("")),
  description: z.string().optional().or(z.literal("")),
  imageUrl: z.string().trim().url("URL ảnh không hợp lệ").optional().or(z.literal("")),
  featured: z.coerce.boolean().default(false),
  isHot: z.coerce.boolean().default(false),
  published: z.coerce.boolean().default(true),
  variants: z.array(variantSchema)
    .min(1, "Cần ít nhất 1 mức giá")
    .max(10, "Tối đa 10 mức giá")
    .refine((arr) => new Set(arr.map((x) => x.sizeLabel)).size === arr.length, {
      message: "Size bị trùng", path: ["variants"],
    }),
});
export type ProductFormValues = z.input<typeof productFormSchema>;
```
Thứ tự validate: gom hết lỗi (không fail-fast). **Giá trị biên**: `name` 1/2/200/201 ký tự; `variants`
0/1/10/11 phần tử; `variants[].price` -1/0/100000000/100000001.

## 4. Luồng xử lý — `FLW`

| Mã | Bước | Nếu fail thì |
|---|---|---|
| FLW01 | `await requireAdmin()` | Redirect login (throw trong `requireAdmin`, không tới bước sau) |
| FLW02 | Parse `variants` từ JSON string trong FormData | Parse lỗi → coi như validate fail, trả lỗi chung |
| FLW03 | `productFormSchema.safeParse(raw)` | Trả `{ ok:false, fieldErrors }` |
| FLW04 | `uniqueProductSlug(slug hoặc slugify(name), excludeId?)` | — (luôn thành công, tự thêm hậu tố) |
| FLW05 | `db.batch([update product, delete variants cũ])` rồi `db.insert(variants mới)` | Catch → `{ ok:false, message }` |
| FLW06 | `revalidateProducts()` | — |
| FLW07 | `redirect(...)` | — (ngoài try/catch) |

```mermaid
sequenceDiagram
  participant C as Client (ProductForm)
  participant A as updateProductAction
  participant DB as Neon Postgres
  C->>A: FormData (variants = JSON string)
  A->>A: requireAdmin()
  A->>A: JSON.parse variants, safeParse
  A->>DB: uniqueProductSlug (SELECT)
  A->>DB: db.batch([UPDATE products, DELETE product_variants])
  A->>DB: INSERT product_variants (mới)
  DB-->>A: OK / lỗi
  A->>A: revalidateProducts()
  A-->>C: redirect (không trả JSON)
```

### 4.1 Tính chất giao dịch

| Câu hỏi | Trả lời |
|---|---|
| Có nhiều thao tác ghi không? | Có — update product + delete variants cũ + insert variants mới (update) |
| Cần atomic? | Driver Neon HTTP **không có `transaction()`** → `db.batch([update, delete])`, sau đó `insert` riêng (xem lý do ở BE DD — không có ràng buộc phải cùng 1 batch với insert vì insert phụ thuộc kết quả xoá) |
| **Idempotent** theo key nào? | `updateProductAction`/`deleteProductAction` idempotent theo `id`. `createProductAction` **không** idempotent (tạo mới mỗi lần gọi) |
| Retry an toàn? | `updateProductAction` retry an toàn. `createProductAction` retry sẽ tạo sản phẩm trùng (chấp nhận — FE đã disable nút khi pending) |

Code đầy đủ:
```ts
"use server";
export async function updateProductAction(id: number, _prev: ActionState, formData: FormData) {
  await requireAdmin();                                            // FLW01
  const raw = { ...Object.fromEntries(formData), variants: JSON.parse(String(formData.get("variants"))) }; // FLW02
  const parsed = productFormSchema.safeParse(raw);                  // FLW03
  if (!parsed.success) return { ok: false, fieldErrors: parsed.error.flatten().fieldErrors };
  const v = parsed.data;
  try {
    const slug = await uniqueProductSlug(v.slug?.trim() || slugify(v.name), id);   // FLW04
    await db.batch([                                                // FLW05
      db.update(products).set({ ...v, slug }).where(eq(products.id, id)),
      db.delete(productVariants).where(eq(productVariants.productId, id)),
    ]);
    await db.insert(productVariants).values(
      v.variants.map((x, i) => ({ productId: id, sizeLabel: x.sizeLabel, price: x.price, sortOrder: i })),
    );
  } catch (error) {
    console.error("[updateProductAction]", error);                  // KHÔNG log payload
    return { ok: false, message: "Không lưu được sản phẩm. Vui lòng thử lại." };
  }
  revalidateProducts();                                             // FLW06
  redirect(`/admin/san-pham?updated=${slug}`);                       // FLW07 — ngoài try/catch
}
```

⚠️ **Mảng lồng `variants` không đi qua `Object.fromEntries(formData)`** — FE phải submit dạng JSON
string trong field ẩn, server `JSON.parse` **trước** `safeParse`.

## 5. Truy cập DB — tham chiếu

| Mã | Action gọi | Hàm/query BE tương ứng |
|---|---|---|
| — | `createProductAction`/`updateProductAction` | `DD-BE-001-DB10`/`DB11` (insert/update + variant) |
| — | `deleteProductAction` | `DD-BE-001-DB12` (soft delete) |
| — | `uniqueProductSlug` | `DD-BE-001` mục slug |

## 6. Cache & revalidation — tham chiếu

| Mã | Nội dung |
|---|---|
| CAC01 | Có — mutation làm cũ dữ liệu public |
| CAC02 | Gọi `revalidateProducts()` — định nghĩa đầy đủ ở `DD-BE-001-CAC01` |

## 7. Bảo mật — `SEC`

| Mã | Nội dung | Cách xử lý |
|---|---|---|
| SEC01 | Xác thực | `requireAdmin()` là **dòng đầu tiên** của cả 3 action |
| SEC02 | CSRF | Server Action: Next check Origin/Host + `serverActions.allowedOrigins` (đã cấu hình ở `03-auth.md`) |
| SEC05 | PII | Sản phẩm không chứa PII — `console.error` chỉ log `error`, không log `raw`/`parsed` |

## 8. Xử lý lỗi — `ERR`

| Mã | Điều kiện | Response | Log level |
|---|---|---|---|
| ERR01 | `id` không tồn tại/đã xoá (update/delete) | `notFound()` ở page trước khi gọi tới action (action tự nó không check — page `[id]/page.tsx` đã `notFound()` nếu record không tồn tại) | không |
| ERR02 | DB lỗi khi lưu | `{ ok:false, message: "Không lưu được sản phẩm. Vui lòng thử lại." }` | `console.error(error)` |
| ERR03 | `categoryId` không hợp lệ | `{ ok:false, fieldErrors }` (VAL04) | không |
| ERR04 | Chưa đăng nhập | Redirect (từ `requireAdmin()`) | không |

## 9. Phi chức năng — `NFR`

| Mã | Tiêu chí | Ngưỡng |
|---|---|---|
| NFR01 | Thời gian phản hồi action | < 1s p95 (bao gồm 2 round-trip DB: slug check + batch) |

## 10. Test hook / lệnh verify

```bash
# Chưa login gọi trực tiếp action (mô phỏng qua POST tới page chứa form) -> phải bị chặn
curl -i -X POST http://localhost:3000/admin/san-pham/moi
```
*(Server Action không có URL cố định để curl trực tiếp như Route Handler — verify bằng cách gọi qua
trang không có cookie session, kỳ vọng bị `requireAdmin()` redirect trước khi tới action.)*

## 11. Rủi ro đã biết liên quan

| # | Rủi ro | Xử lý |
|---|---|---|
| 15 | Slug tiếng Việt gần như chắc chắn trùng | `uniqueProductSlug()` bắt buộc ở FLW04, cả create và update (loại trừ id hiện tại) |
| 20 | Neon HTTP không transaction | `db.batch()` cho update+delete; insert variant mới chạy sau (chấp nhận vì phụ thuộc kết quả xoá) |
