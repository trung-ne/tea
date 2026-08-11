# DD-BE-<NNN> — <Tên tính năng> (Backend / Data access)

| | |
|---|---|
| **Mã DD** | DD-BE-<NNN> |
| **Loại** | Tầng truy cập dữ liệu (query + mutation logic) cho 1 màn hình/tính năng |
| **Version / Ngày** | 1.0 · YYYY-MM-DD |
| **Truy vết** | `.claude/plans/demo-tea-admin/01-db-schema.md` · `DD-DATA-<NNN>` (nếu có, cho cấu trúc bảng gốc) |
| **Trạng thái** | Draft |

## Liên kết bộ 3 *(bắt buộc)*
| Tầng | File |
|---|---|
| FE | `doc/DD-<VÙNG>-<NNN>-FE-<ten>.md` |
| API | `doc/DD-API-<NNN>-<ten>.md` |
| **BE (file này)** | mô tả query/mutation/cache — **không** mô tả HTTP contract (đó là việc của API) |

## 0. Open Question
| # | Câu hỏi | Người chốt | Ảnh hưởng |
|---|---|---|---|

## 1. Phạm vi

**Mục tiêu**: Liệt kê toàn bộ hàm trong `lib/queries/*` (và `lib/queries/admin/*`) mà API DD tương ứng
gọi tới, cộng chi tiết SQL/Drizzle logic phía sau mỗi hàm.

**Trong phạm vi**: query đọc + mutation ghi phục vụ đúng 1 màn hình/tính năng.
**NGOÀI phạm vi**: cấu trúc bảng (→ `DD-DATA-<NNN>` nếu bảng đã có DD riêng), HTTP request/response
(→ API DD).

## 2. Bảng liên quan

| Bảng | Vai trò trong tính năng này | DD định nghĩa bảng |
|---|---|---|
| | | `DD-DATA-<NNN>` mục `<X>` hoặc "định nghĩa ngay trong DD này nếu bảng mới, chưa có DD riêng" |

## 3. Query đọc — `DB`

| Mã | Hàm | File | Public/Admin | Điều kiện WHERE | JOIN | ORDER BY | LIMIT | Cache tag | revalidate |
|---|---|---|---|---|---|---|---|---|---|
| DB01 | | `lib/queries/<x>.ts` | Public | `published = true AND deleted_at IS NULL` | | | | `CACHE_TAGS.x` | 3600 |
| DB02 | | `lib/queries/admin/<x>.ts` | Admin | `deleted_at IS NULL` (không filter `published`) | | | | — (không cache) | — |

**2 rule cứng của dự án — nhắc lại để không quên**:
1. Query public **luôn** `published = true` **và** `deleted_at IS NULL` (trừ bảng không soft-delete).
2. Query admin **không cache**, **không filter** `published`, **vẫn filter** `deleted_at IS NULL`.

### SQL / Drizzle logic chi tiết cho mỗi query phức tạp
```sql
-- DB01: <mô tả bằng lời + SQL thật hoặc pseudocode Drizzle>
SELECT ...
FROM ...
WHERE ...
```
Với mỗi query có JOIN/aggregate: nêu rõ **vì sao 1 round-trip** (không N+1), và cột nào bị loại khỏi
SELECT ở list view (vd cột markdown dài).

### Dedupe & cache 2 lớp *(nếu áp dụng)*
```ts
export const getXBySlug = cache(async (slug: string) => getXBySlugCached(slug));   // dedupe 1 render
const getXBySlugCached = unstable_cache(async (slug) => {...}, [...], { tags, revalidate: 3600 });
```

## 4. Mutation — `DB`

| Mã | Hàm/Action gọi tới | Thao tác | Bảng | Idempotent | Transaction/batch |
|---|---|---|---|---|---|
| DB10 | | INSERT/UPDATE/soft DELETE | | | `db.batch([...])` nếu >1 câu lệnh (Neon HTTP không có `transaction()`) |

### Soft delete *(nếu áp dụng)*
- Xoá = `UPDATE ... SET deleted_at = now()`, **không** `DELETE`.
- Slug đã xoá vẫn chiếm chỗ unique (nếu bảng có slug).

### Ràng buộc nghiệp vụ ở tầng BE (không enforce được bằng DB constraint)
| Ràng buộc | Vì sao không dùng DB constraint | Enforce ở đâu |
|---|---|---|
| vd "product phải có ≥1 variant" | Postgres không check "phải có con" nếu không dùng trigger | zod ở API DD, **không** ở đây |

## 5. Cache & revalidation — `CAC`

| Mã | Nội dung |
|---|---|
| CAC01 | Tag: `CACHE_TAGS.<x>` |
| CAC02 | Hàm revalidate: `revalidateXxx()` trong `lib/cache.ts` — dán nguyên code nếu là hàm mới |
| CAC03 | Danh sách **đầy đủ** `revalidatePath(...)` bên trong hàm — liệt kê hết, đây là chỗ dễ thiếu nhất |
| CAC04 | Route/component khác bị ảnh hưởng ngoài phạm vi màn hình này (vd category đổi → Header mọi trang) |

## 6. Hiệu năng

| Tiêu chí | Giá trị |
|---|---|
| Index dùng | |
| Round-trip / lần gọi hàm chính | |
| Kích thước dữ liệu dự kiến | |

## 7. Rủi ro đã biết liên quan
| # | Rủi ro (từ `08-rui-ro-va-follow-up.md`) | Xử lý trong BE này |
|---|---|---|

## 8. Verify

- [ ] `npx tsc --noEmit` xanh
- [ ] Test trực tiếp query bằng `db:studio` hoặc script tạm
- [ ] Sửa 1 record qua mutation → query đọc phản ánh đúng ngay (test cache invalidation)
- [ ] Không N+1 (đếm số query thực tế khi render list)
