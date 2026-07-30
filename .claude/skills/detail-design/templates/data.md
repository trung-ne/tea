# DD-DATA-<NNN> — <Tên thay đổi dữ liệu>

| | |
|---|---|
| **Mã DD** | DD-DATA-<NNN> |
| **Loại** | Thêm bảng / Thêm cột / Sửa cột / Thêm index / Thêm query |
| **Bảng liên quan** | |
| **Version / Ngày** | 1.0 · YYYY-MM-DD |
| **Truy vết** | `01-db-schema.md` mục `<X>` |
| **Trạng thái** | Draft / Reviewed / Approved |

## 0. Open Question
| # | Câu hỏi | Người chốt | Ảnh hưởng |
|---|---|---|---|

## 1. Lý do thay đổi

**Vấn đề hiện tại**:

**Vì sao phải đổi schema** *(không giải quyết được ở tầng query/app)*:

> ⚠️ Kiểm `08-rui-ro-va-follow-up.md` Phần C trước: có thể việc này đã được cân nhắc và **quyết định
> không làm** (vd đưa `data/about.ts`/`data/franchise.ts` vào DB).

## 2. Thiết kế schema

### 2.1 Cột mới / bảng mới
| Cột | Type Drizzle | Type SQL | Nullable | Default | Unique | Index | Ý nghĩa |
|---|---|---|---|---|---|---|---|
| | `varchar("x", { length: 120 })` | `varchar(120)` | | | | | |

Quy ước bắt buộc của dự án:
- PK: `integer("id").primaryKey().generatedAlwaysAsIdentity()`
- Business key: `slug` + `unique("<table>_slug_key")`
- Thứ tự: cột **`sort_order`** (không phải `order` — từ khoá SQL); field TS vẫn là `order`
- Timestamps: spread `...timestamps()` *(factory function — không dùng chung object literal, column
  builder của Drizzle là mutable)*
- Trạng thái: `published boolean` *(không phải status enum)*
- Xoá: `deleted_at` nullable — chỉ cho 4 bảng nội dung (`products`, `news_articles`, `stores`, `faqs`)
- FK có con: `onDelete: "restrict"` — **không bao giờ `cascade`**
- Third-arg của `pgTable` là **array**: `(t) => [ unique(...), index(...) ]`

### 2.2 Với bảng đã có dữ liệu
- [ ] Cột mới là **nullable** hoặc có `.default()` *(nếu không → migration fail)*
- [ ] Nếu cần NOT NULL: làm **2 bước** — thêm nullable + backfill, PR sau mới siết constraint
- [ ] Rename/drop cột: tách PR riêng, không trộn với thay đổi khác

### 2.3 Ảnh hưởng tới unique constraint / soft delete
> Slug của record đã soft-delete **vẫn chiếm chỗ** unique → tạo lại cùng tên ra `-2`. Đây là quyết
> định có chủ đích (partial index `WHERE deleted_at IS NULL` phức tạp hơn mức cần thiết).
> Nếu DD này muốn đổi → phải nêu lý do và cập nhật `01-db-schema.md`.

## 3. Migration

| | |
|---|---|
| Lệnh | `npm run db:generate` → **đọc SQL sinh ra trong `drizzle/`** → `npm run db:migrate` |
| **Không** dùng | `db:push` cho thay đổi thật *(không sinh file migration → mất history, Netlify không có gì để apply)* |
| Đảo ngược được? | Có / Không — nếu không thì nêu kế hoạch backup |
| Cần backfill? | Có / Không — nếu có thì viết script vào `scripts/` |
| Downtime | Không / `<mô tả>` |

**SQL dự kiến**:
```sql
ALTER TABLE ... ;
```

## 4. Tác động lan toả — bảng bắt buộc điền đủ

| Tầng | File | Cần sửa gì | Đã liệt kê hết? |
|---|---|---|---|
| Type | `types/<x>.ts` | | |
| Query public | `lib/queries/<x>.ts` | thêm vào projection | |
| Query admin | `lib/queries/admin/<x>.ts` | | |
| Validate | `lib/validations/<x>.ts` | | |
| Form admin | `components/admin/` + form entity | | |
| Component render | `ProductCard` / `NewsCard` / … | | |
| Seed | `scripts/seed-data/<x>.ts` | | |
| Cache | `lib/cache.ts` | tag mới? | |
| SEO / JSON-LD | `lib/seo/schema.ts` | vd 2 giá → `AggregateOffer` thay `Offer` | |
| Sitemap | `app/sitemap.ts` | `lastModified` đổi? | |
| Plan | `.claude/plans/demo-tea-admin/01-db-schema.md` | **bắt buộc cập nhật** để plan khớp code | |

## 5. Query mới / query đổi — `DB`

| Mã | Hàm | File | SQL logic | Cache tag | revalidate | Số round-trip |
|---|---|---|---|---|---|---|
| DB01 | | | | | 3600 | 1 |

2 rule cứng:
- `lib/queries/*` (public): **luôn** `published = true` **và** `deleted_at IS NULL`, có cache
- `lib/queries/admin/*`: **không** cache, **không** filter `published`, **vẫn** filter `deleted_at`

Bọc 2 lớp: React `cache()` (dedupe trong 1 render) + `unstable_cache` (xuyên request, invalidate bằng tag).
**Không truyền cả object entity vào hàm cached** — `unstable_cache` key theo argument đã serialize.

## 6. Hiệu năng

| Tiêu chí | Giá trị |
|---|---|
| Index nào phục vụ query nào | |
| Có nguy cơ N+1? | |
| Số row dự kiến | |
| Cột lớn (text markdown) có bị SELECT ở list view? | *(list view nên bỏ `content` ra khỏi projection)* |

## 7. Rollback

| Bước | Cách rollback |
|---|---|
| | |

## 8. Verify sau khi migrate

- [ ] `npm run db:studio` → mắt thấy cột/dữ liệu đúng
- [ ] `npx tsc --noEmit` xanh
- [ ] `npm run build` xanh *(cần `DATABASE_URL` vì `generateStaticParams` query DB)*
- [ ] Sửa 1 record trong `/admin` → reload trang public → **thấy đổi** *(test cache invalidation)*
- [ ] Seed chạy lại được: `npm run db:seed` *(upsert `ON CONFLICT`)*
- [ ] `01-db-schema.md` đã cập nhật
