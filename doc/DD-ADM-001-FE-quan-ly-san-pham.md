# DD-ADM-001-FE — Quản lý sản phẩm (Frontend)

| | |
|---|---|
| **Mã DD** | DD-ADM-001-FE |
| **Loại** | FE — Màn hình admin (list + form create/edit) |
| **Route** | `/admin/san-pham`, `/admin/san-pham/moi`, `/admin/san-pham/[id]` |
| **Version / Ngày** | 1.0 · 2026-08-01 |
| **Truy vết** | `04-admin-crud.md` mục "Sản phẩm + variants" |
| **Trạng thái** | Draft |

## Liên kết bộ 3
| Tầng | File |
|---|---|
| **FE (file này)** | UI/component/state |
| API | `doc/DD-API-001-san-pham-actions.md` |
| BE | `doc/DD-BE-001-san-pham-data.md` |

## 0. Open Question

| # | Câu hỏi | Người chốt | Ảnh hưởng nếu chưa chốt |
|---|---|---|---|
| Q1 | Preset "L + XL" trong `VariantRepeater` có cần tự thêm 2 dòng theo tên chuẩn không, hay để trống? | Chủ dự án | Không chặn — mặc định preset điền `sizeLabel: "L"` / `"XL"` |

## 1. Mục tiêu & phạm vi

**Mục tiêu**: Admin xem danh sách, tạo, sửa sản phẩm — mỗi sản phẩm có 1 hoặc nhiều mức giá theo size,
upload ảnh, gắn danh mục.

**Trong phạm vi**
- List có filter theo danh mục + trạng thái published
- Form create/edit với `VariantRepeater` (≥1 dòng giá)
- Soft delete (nút xoá + xác nhận)
- Upload ảnh qua `ImageField`

**NGOÀI phạm vi**
- Kéo-thả sắp xếp thứ tự sản phẩm trong danh mục (chỉ sửa `sort_order` bằng số nhập tay)
- Import hàng loạt từ Excel/CSV
- Lịch sử thay đổi giá (chỉ thấy giá hiện tại)

## 2. Người dùng & phân quyền — `SEC`

| Mã | Vai trò | Quyền | Hành vi khi không đủ quyền |
|---|---|---|---|
| SEC01 | Khách (chưa login) | Không truy cập được | `proxy.ts` redirect `/admin/login?next=/admin/san-pham` |
| SEC02 | Admin | Full CRUD | — |

- `proxy.ts` chặn route này qua matcher `/admin/:path*`
- `requireAdmin()` gọi ở `app/admin/(protected)/layout.tsx` (chi tiết action-level xem
  `DD-API-001-SEC*`)
- Metadata `robots: { index: false, follow: false }` (kế thừa từ layout `(protected)`)

## 3. Bố cục & thành phần UI — `UI`

### 3.1 Màn list `/admin/san-pham`

```
┌─────────────────────────────────────────────────────┐
│ Sản phẩm                          [+ Thêm sản phẩm] │
│ [Danh mục: Tất cả ▾]  [Trạng thái: Tất cả ▾]         │
├───────┬──────────────┬──────────┬────────┬──────────┤
│ Ảnh   │ Tên           │ Danh mục │ Giá    │ Trạng thái│ ⋮ │
├───────┼──────────────┼──────────┼────────┼──────────┤
│ [img] │ Trà Sữa Gia Gia│ Trà sữa │26-32k  │ Xuất bản │ ⋮ │
└───────┴──────────────┴──────────┴────────┴──────────┘
```

| Mã | Thành phần | Loại | Nguồn dữ liệu | Ghi chú |
|---|---|---|---|---|
| UI01 | Filter danh mục | Select | `getProductCategories()` (kể cả draft) | `searchParams.danhMuc` |
| UI02 | Filter trạng thái | Select | `["all","published","draft"]` | `searchParams.trangThai` |
| UI03 | Cột "Giá" | Text tính toán | `priceFrom === priceTo ? "${priceFrom}đ" : "${priceFrom}-${priceTo}k"` | 0 variant → hiện `⚠ Chưa có giá` màu cảnh báo |
| UI04 | `RowActions` | DropdownMenu | — | "Sửa" + `DeleteConfirm` |

### 3.2 Form create/edit

```
┌─ Thông tin cơ bản ────────────────────────────────┐
│ Tên (VN)*        [___________]                    │
│ Tên (EN)         [___________]                    │
│ Slug             [___________]  (auto từ Tên VN)   │
│ Danh mục*        [Select ▾]                        │
│ Mô tả ngắn       [___________]                     │
│ Mô tả đầy đủ     [Textarea markdown]               │
│ Ảnh              [ImageField]                      │
├─ Mức giá * ───────────────────────────────────────┤
│ Size        Giá (VND)         [x]                  │
│ [L______]  [26000____]        [x]                  │
│ [XL_____]  [32000____]        [x]                  │
│                          [+ Thêm mức giá] [L+XL nhanh]│
├─ Tuỳ chọn ────────────────────────────────────────┤
│ [ ] Nổi bật (featured)   [ ] Hot 🔥   [x] Xuất bản  │
└────────────────────────────────────────────────────┘
                                    [Huỷ]  [Lưu]
```

Field trên form map 1-1 sang field ở `DD-API-001-VAL*` (tên `camelCase` giống hệt, xem bảng liên kết).

### 3.3 Server / Client component

| File | RSC hay `"use client"` | Vì sao | Props |
|---|---|---|---|
| `app/admin/(protected)/san-pham/page.tsx` | RSC (async) | List không cần interactivity, filter qua `searchParams`; gọi `listProductsAdmin()` (xem `DD-BE-001-DB01`) | — |
| `app/admin/(protected)/san-pham/[id]/page.tsx` | RSC (async) | Fetch product + variants + categories rồi render form (`DD-BE-001-DB02`) | — |
| `app/admin/(protected)/san-pham/ProductForm.tsx` | `"use client"` | RHF + `useFieldArray` cần state | `{ categories, defaultValues?, action }` |
| `components/admin/VariantRepeater.tsx` | `"use client"` | Mảng động, thêm/xoá dòng | `{ control, name: "variants" }` (RHF) |

### 3.4 Component tái sử dụng
| Component | Đường dẫn | Dùng cho |
|---|---|---|
| `DataTable`, `RowActions`, `DeleteConfirm`, `StatusBadge`, `SlugField`, `ImageField`, `SelectField`, `SwitchField` | `components/admin/` | Toàn bộ form/list |
| `VariantRepeater` *(mới, tạo trong DD này)* | `components/admin/VariantRepeater.tsx` | Mảng giá theo size |

### 3.5 Responsive
| Breakpoint | Bố cục |
|---|---|
| < 640px | List: card thay vì bảng (ẩn cột danh mục). Form: 1 cột, `VariantRepeater` full-width |
| ≥ 640px | Bảng đầy đủ, form 2 cột cho "Thông tin cơ bản" |

### 3.6 Trạng thái màn hình
| Trạng thái | Hiển thị |
|---|---|
| Rỗng (chưa có sản phẩm) | "Chưa có sản phẩm nào. [+ Thêm sản phẩm]" |
| Lỗi tải dữ liệu | Toast `Không tải được danh sách. Vui lòng thử lại.` |
| 404 (edit id không tồn tại) | `notFound()` → 404 chuẩn admin |

## 4. Dữ liệu vào / ra — trang nhận gì để render

### 4.1 `params` / `searchParams`
| Tên | Kiểu | Bắt buộc | Mặc định | Xử lý khi sai |
|---|---|---|---|---|
| `params.id` (edit) | `Promise<{id: string}>` | Có | — | `Number.isInteger` fail → `notFound()` |
| `searchParams.danhMuc` | `Promise<{danhMuc?: string}>` | Không | `"all"` | slug không tồn tại → coi như "all" |
| `searchParams.trangThai` | | Không | `"all"` | giá trị lạ → coi như "all" |

### 4.2 Props nhận từ server component
| Component | Props | Kiểu | Nguồn |
|---|---|---|---|
| `ProductForm` | `defaultValues?: ProductFormValues` | `types/product.ts` | `DD-BE-001-DB02` (`getProductWithVariantsById`) |
| List table | `rows: ProductAdminRow[]` | | `DD-BE-001-DB01` (`listProductsAdmin`) |

## 5. Validate — hiển thị lỗi (rule đầy đủ xem `DD-API-001-VAL*`)

| Mã tham chiếu | Field | Hiển thị lỗi ở đâu |
|---|---|---|
| VAL01 | `name` | Dưới input "Tên (VN)" |
| VAL04 | `categoryId` | Dưới Select "Danh mục" |
| VAL06/07/08/09 | `variants` | Dưới từng dòng `VariantRepeater` tương ứng; `VAL06` (≥1 dòng) hiện ở cuối bảng variant |
| VAL10 | `imageUrl` | Dưới `ImageField` |

Schema import từ `lib/validations/product.ts` (định nghĩa ở API DD), dùng với `zodResolver`. Gom hết
lỗi trong 1 lần submit (không fail-fast) để admin sửa 1 lượt.

## 6. Hành vi người dùng — sự kiện & điều hướng (luồng server xem `DD-API-001-FLW*`)

| Mã | Sự kiện | Gọi gì | UI phản hồi | Sau khi xong |
|---|---|---|---|---|
| UX01 | Mở form create | — | Render trống, `variants` mặc định 1 dòng | — |
| UX02 | Mở form edit | — | Render đầy đủ variant hiện có theo `sort_order` | `id` sai → 404 |
| UX03 | Bấm "+ Thêm mức giá" | `useFieldArray.append` | Thêm 1 dòng trống vào `VariantRepeater` | Disable nút ở dòng 10 |
| UX04 | Bấm nút xoá 1 dòng variant | `useFieldArray.remove` | Xoá dòng khỏi UI (chưa lưu DB) | Nếu còn 0 dòng → hiện lỗi VAL06 ngay, chưa cho submit |
| UX05 | Bấm "Lưu" | `createProductAction`/`updateProductAction` qua `useTransition` | Nút disable + spinner | Server redirect, hoặc hiện lỗi field |
| UX06 | Bấm "Xoá" (list) | `DeleteConfirm` → `deleteProductAction` | `AlertDialog` xác nhận trước | Toast + list tự cập nhật (redirect kèm `?deleted=1`) |

```mermaid
flowchart TD
  A[Bấm Lưu] --> B[serialize variants thành JSON string, submit FormData]
  B --> C{action trả lỗi field?}
  C -->|Có| D[form.setError từng field, bật lại nút]
  C -->|Không| E[Server đã redirect - xem DD-API-001]
```

⚠️ **Submit `variants` dạng JSON string trong field ẩn** — mảng lồng không đi qua
`Object.fromEntries(FormData)` được (chi tiết server-side parse xem `DD-API-001`).

### 6.1 Slug
- `SlugField` auto-fill từ "Tên (VN)", dừng khi user tự sửa slug.
- Đổi slug sản phẩm đã tồn tại → cảnh báo UI: `Đổi slug sẽ làm hỏng link cũ đã được index`.

## 7. Cache — ảnh hưởng UX (chi tiết tag/revalidate xem `DD-BE-001-CAC*`)

| Mã | Nội dung |
|---|---|
| CAC-FE01 | `/admin/san-pham` không cache — luôn query mới (admin phải thấy draft mới nhất) |
| CAC-FE02 | Sau `createProductAction`/`updateProductAction`/`deleteProductAction`, server tự `redirect()` về list kèm query string (`?created=`/`?updated=`/`?deleted=`) → 1 `useEffect` nhỏ đọc query đó và `toast.success` |

## 8. Xử lý lỗi — hiển thị cho người dùng (mã lỗi/log xem `DD-API-001-ERR*`)

| Mã tham chiếu | Điều kiện | Hiển thị trên FE |
|---|---|---|
| ERR01 | `id` không tồn tại/đã xoá | `notFound()` → trang 404 admin |
| ERR02 | DB lỗi khi lưu | Toast `Không lưu được sản phẩm. Vui lòng thử lại.`, form giữ nguyên dữ liệu |
| ERR03 | Danh mục không hợp lệ | Lỗi field dưới Select |
| ERR05 | Upload ảnh lỗi | Toast riêng của `ImageField`, giữ ảnh cũ |

## 9. Ảnh — `UI`

| | |
|---|---|
| Field | `products.image_url` nullable |
| Upload qua | `ImageField` → `/api/admin/upload` (folder `products`) |
| Giới hạn | ≤4MB, `image/jpeg\|png\|webp` |
| Không có ảnh | Card hiện `MiniCup` placeholder (đã có sẵn trong `ProductCard`) |

## 10. SEO — Không áp dụng (màn admin, `robots: { index: false }`)

## 11. PII & bảo mật dữ liệu — Không áp dụng (sản phẩm không chứa PII)

## 12. Phi chức năng — `NFR`

| Mã | Tiêu chí | Ngưỡng |
|---|---|---|
| NFR01 | List load | < 800ms p95 |
| NFR04 | A11y | `VariantRepeater` nút xoá có `aria-label="Xoá mức giá <size>"` |
| NFR06 | Ngôn ngữ | 100% tiếng Việt |

## 13. Tác động tới phần khác

| Bị ảnh hưởng | Ảnh hưởng gì | Cần sửa gì |
|---|---|---|
| `ProductCard.tsx` | Không còn `product.price` | Đổi sang `priceFrom`/`priceTo` |
| `app/(public)/san-pham/[slug]/page.tsx` | Detail hiện bảng giá theo size | Render `variants[]` |

## 14. Rủi ro đã biết liên quan màn này

| # | Rủi ro | Cách xử lý |
|---|---|---|
| 15 | Slug tiếng Việt gần như chắc chắn trùng | Xử lý ở BE (`uniqueSlug()`), FE chỉ hiện preview slug |

## 15. Phụ thuộc / chặn

- [ ] Cần Bước 9 (admin shared blocks) xong trước, đặc biệt `VariantRepeater`/`ImageField`
- [ ] Cần `DD-API-001` và `DD-BE-001` xong (action + query phải tồn tại trước khi form gọi được)
