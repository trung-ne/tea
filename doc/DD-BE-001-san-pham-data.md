# DD-BE-001 — Sản phẩm (Backend / Data access)

| | |
|---|---|
| **Mã DD** | DD-BE-001 |
| **Loại** | Tầng truy cập dữ liệu cho màn quản lý sản phẩm |
| **Version / Ngày** | 1.0 · 2026-08-01 |
| **Truy vết** | `DD-DATA-001-schema-tong-the.md` mục 2.1/2.3 (cấu trúc bảng gốc) |
| **Trạng thái** | Draft |

## Liên kết bộ 3
| Tầng | File |
|---|---|
| FE | `doc/DD-ADM-001-FE-quan-ly-san-pham.md` |
| API | `doc/DD-API-001-san-pham-actions.md` |
| **BE (file này)** | Query/mutation/cache |

## 0. Open Question — Không có

## 1. Phạm vi

**Mục tiêu**: Toàn bộ hàm `lib/queries/products.ts` + `lib/queries/admin/products.ts` mà
`DD-API-001` gọi tới, cộng SQL/Drizzle logic phía sau.

**NGOÀI phạm vi**: cấu trúc bảng `products`/`product_variants` (→ `DD-DATA-001` mục 2.1/2.3), HTTP
request/response (→ `DD-API-001`).

## 2. Bảng liên quan

| Bảng | Vai trò | DD định nghĩa |
|---|---|---|
| `products` | Entity chính | `DD-DATA-001` mục 2.1 |
| `product_variants` | Giá theo size, con của `products` | `DD-DATA-001` mục 2.1/2.3 |
| `product_categories` | JOIN lấy tên danh mục | `DD-DATA-001` mục 2.1 |

## 3. Query đọc — `DB`

| Mã | Hàm | File | Public/Admin | Điều kiện | Cache tag | revalidate |
|---|---|---|---|---|---|---|
| DB01 | `listProductsAdmin(filter)` | `lib/queries/admin/products.ts` | Admin | `deleted_at IS NULL`; filter thêm `categoryId`/`published` nếu `filter` có | — (không cache) | — |
| DB02 | `getProductWithVariantsById(id)` | cùng file | Admin | `deleted_at IS NULL` | — | — |
| DB03 | `getProductsByCategory(categorySlug)` | `lib/queries/products.ts` | Public | `published = true AND deleted_at IS NULL` | `products` | 3600 |
| DB04 | `getProductBySlug(slug)` | cùng file | Public | như trên | `products` | 3600 |

### SQL/Drizzle chi tiết — aggregate giá (dùng cho DB01, DB03)

```sql
SELECT p.*, c.slug AS category_slug, c.name AS category_name,
       MIN(v.price) AS price_from,
       MAX(v.price) AS price_to,
       COUNT(v.id)  AS variant_count
FROM products p
JOIN product_categories c ON c.id = p.category_id
LEFT JOIN product_variants v ON v.product_id = p.id
WHERE p.deleted_at IS NULL
  -- Public (DB03/DB04) thêm: AND p.published = true
GROUP BY p.id, c.slug, c.name
ORDER BY p.sort_order, p.id
```
**1 round-trip**, không N+1. `content`/`description` (markdown dài) **không** đưa vào SELECT ở list
view (chỉ cần ở detail — DB02/DB04).

### SQL detail — đủ danh sách variant (dùng cho DB02, DB04)
```sql
COALESCE(
  json_agg(json_build_object('sizeLabel', v.size_label, 'price', v.price) ORDER BY v.sort_order)
    FILTER (WHERE v.id IS NOT NULL),
  '[]'
) AS variants
```

### Dedupe & cache 2 lớp (DB04, public)
```ts
export const getProductBySlug = cache(async (slug: string) => getProductBySlugCached(slug));
const getProductBySlugCached = unstable_cache(
  async (slug) => { /* SQL trên + variants */ },
  ["product-by-slug"],
  { tags: [CACHE_TAGS.products], revalidate: 3600 },
);
```

## 4. Mutation — `DB`

| Mã | Action gọi tới | Thao tác | Bảng | Idempotent | Transaction/batch |
|---|---|---|---|---|---|
| DB10 | `createProductAction` | `INSERT products` → `INSERT product_variants` | cả 2 | Không | 2 câu lệnh tuần tự (insert product cần `id` trả về trước khi insert variant, `db.batch` không hỗ trợ lấy `RETURNING id` giữa các câu lệnh trong cùng batch để dùng ngay — nên **không** dùng batch ở đây, chạy tuần tự) |
| DB11 | `updateProductAction` | `UPDATE products` + `DELETE product_variants WHERE product_id` (batch) → `INSERT product_variants` (sau) | cả 2 | Có (theo `id`) | `db.batch([update, delete])` rồi `insert` riêng — xem lý do ở `DD-API-001` mục 4.1 |
| DB12 | `deleteProductAction` | `UPDATE products SET deleted_at = now()` | `products` | Có | 1 câu lệnh, không cần batch. `product_variants` con bị xoá **thật** qua `onDelete: "cascade"` — không phải soft delete, là hệ quả tự động của FK |

### Soft delete
- Xoá = `UPDATE products SET deleted_at = now()`, **không** `DELETE`.
- `product_variants` **không** soft delete — `onDelete: "cascade"` là ngoại lệ có chủ đích (xem
  `DD-DATA-001` mục 2.3): variant là phần thân của product, xoá product thì variant biến mất vĩnh viễn,
  không phục hồi cùng lúc phục hồi product (nếu sau này có màn khôi phục — hiện chưa có).
- Slug đã xoá vẫn chiếm chỗ unique → tạo lại cùng tên ra `-2`.

### Ràng buộc nghiệp vụ ở tầng BE
| Ràng buộc | Vì sao không dùng DB constraint | Enforce ở đâu |
|---|---|---|
| Product phải có ≥1 variant | Postgres không check "phải có con" nếu không dùng trigger | zod ở `DD-API-001-VAL06`, **không** ở DB |
| `(product_id, size_label)` không trùng | **Có** dùng được — `unique` constraint | DB (`product_variants_product_size_key`) — lớp 2 phía sau `VAL09` |

### Slug
```ts
// lib/db/slug.ts — dùng chung mọi entity có slug
export async function uniqueProductSlug(base: string, excludeId?: number): Promise<string> {
  // thử base, base-2, base-3... loại trừ excludeId khi edit
}
```
Gọi ở cả `createProductAction` (FLW04, không `excludeId`) và `updateProductAction` (FLW04, có
`excludeId = id`).

## 5. Cache & revalidation — `CAC`

```ts
// lib/cache.ts
export function revalidateProducts() {
  revalidateTag(CACHE_TAGS.products);
  revalidatePath("/");
  revalidatePath("/san-pham");
  revalidatePath("/san-pham/[slug]", "page");
  revalidatePath("/san-pham/danh-muc/[slug]", "page");
}
```

| Mã | Nội dung |
|---|---|
| CAC01 | Hàm `revalidateProducts()` ở trên — gọi từ cả `createProductAction`, `updateProductAction`, `deleteProductAction` |
| CAC02 | Tag: `CACHE_TAGS.products` |
| CAC03 | `revalidatePath` dạng `[slug]`/`[slug]` (không phải literal path) → tự phủ **mọi** sản phẩm/danh mục, kể cả khi đổi `categoryId` sang danh mục khác |
| CAC04 | Route/component khác: `Header`/`Footer` **không** ảnh hưởng bởi sửa sản phẩm (chỉ ảnh hưởng khi đổi *danh mục*, xem DD khác cho màn danh mục sản phẩm) |

## 6. Hiệu năng

| Tiêu chí | Giá trị |
|---|---|
| Index dùng | `products_category_idx (category_id, sort_order)`, `product_variants_product_idx (product_id, sort_order)` |
| Round-trip / lần render list | 1 (JOIN + `GROUP BY` + `json_agg`) |
| Kích thước dữ liệu dự kiến | ≤ vài trăm sản phẩm, ≤10 variant/sản phẩm |

## 7. Rủi ro đã biết liên quan

| # | Rủi ro | Xử lý |
|---|---|---|
| 20 | Neon HTTP không transaction | `db.batch()` cho update+delete variant; insert variant mới chạy sau như bước riêng |
| 27 | `product_variants` cascade là ngoại lệ có chủ đích | Comment rõ trong `lib/db/schema.ts` tại định nghĩa FK |

## 8. Verify

- [ ] `npx tsc --noEmit` xanh
- [ ] Insert tay 1 product + 2 variant qua `db:studio` → `listProductsAdmin()` trả đúng `priceFrom`/`priceTo`
- [ ] Sửa giá 1 variant qua `updateProductAction` → `getProductBySlug()` phản ánh ngay (sau `revalidateProducts()`)
- [ ] Không N+1: `EXPLAIN` query DB01/DB03 chỉ có 1 statement
- [ ] Xoá product có 2 variant → `product_variants` mất theo (test cascade)
