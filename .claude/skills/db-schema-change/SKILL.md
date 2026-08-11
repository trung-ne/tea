---
name: db-schema-change
description: Use when touching the database layer of Demo Tea — adding/altering a table or column, writing or changing a query in lib/queries/*, running a migration, seeding, or wiring cache invalidation. Triggers on "thêm bảng", "thêm cột", "sửa schema", "migration", "drizzle", "thêm query", "sửa query", "cache không cập nhật", "revalidate", "seed", or any edit to lib/db/*, lib/queries/*, lib/cache.ts, drizzle/, scripts/seed*.
---

# DB schema & query layer — Demo Tea

Đọc `.claude/plans/demo-tea-admin/01-db-schema.md` trước khi bắt đầu nếu chưa có trong context.
Đó là source of truth; skill này là quy trình thực thi.

**Đã có `doc/DD-DATA-001-schema-tong-the.md`** — bao trùm toàn bộ 11 bảng lần migrate đầu tiên
(`product_variants` giá theo size, `promotions` khuyến mãi). Đọc trước khi sửa bất kỳ bảng nào trong
đó. Query/mutation **riêng cho 1 màn hình cụ thể** đã có BE DD tách riêng: `doc/DD-BE-001-san-pham-data.md`
(sản phẩm), `doc/DD-BE-002-khuyen-mai-data.md` (khuyến mãi) — sửa query cho các entity này thì đọc BE DD
tương ứng, không chỉ đọc `DD-DATA-001`. Thêm bảng/cột mới ngoài các DD này → dùng skill `detail-design`
viết DD mới (`data.md` cho schema thuần, hoặc bộ 3 FE/API/BE nếu gắn 1 màn hình) trước khi migrate.
Trước khi code, dùng skill `code-from-dd` để nạp đúng bộ tài liệu.

## Trước khi sửa gì

1. Đọc `lib/db/schema.ts` hiện tại — **đừng đoán tên cột**.
2. Kiểm `PROGRESS.md` xem bước nào đã xong.
3. Nếu định thêm bảng cho nội dung mới: kiểm `08-rui-ro-va-follow-up.md` Phần C — có thể đã có quyết
   định "giữ static, không đưa vào DB" (vd `data/about.ts`, `data/franchise.ts`).

## Quy ước schema — copy đúng, đừng sáng tạo

| Hạng mục | Quy ước |
|---|---|
| PK | `integer("id").primaryKey().generatedAlwaysAsIdentity()` |
| Business key | `slug` + `unique("<table>_slug_key")` |
| Thứ tự | cột **`sort_order`** (không phải `order` — từ khoá SQL), field TS vẫn là `order` |
| Timestamps | spread `...timestamps()` — factory function, **không** dùng chung object literal (column builder là mutable) |
| Trạng thái | `published boolean` (không phải status enum) |
| Xoá | `deleted_at` nullable cho 4 bảng nội dung (`products`, `news_articles`, `stores`, `faqs`). **Không** cho category / `admin_users` / `contact_submissions` |
| FK có con | `onDelete: "restrict"`. **Không bao giờ `cascade`** |
| FK optional | `onDelete: "set null"` + cột nullable |
| Ảnh | `image_url` / `cover_image_url` text nullable |
| Markdown | `text`, 1 dòng trống = 1 đoạn; query layer split bằng `toParagraphs()` |
| Ngày (không giờ) | `date("...", { mode: "string" })` → trả `"YYYY-MM-DD"` |

Third-arg của `pgTable` là **array** (`(t) => [ unique(...), index(...) ]`), dạng object đã deprecated.

## Thêm cột mới — checklist

- [ ] Thêm vào `lib/db/schema.ts` với type Drizzle đúng
- [ ] **Nullable hoặc có `.default()`** nếu bảng đã có dữ liệu (nếu không migration fail)
- [ ] `npm run db:generate` → **đọc file SQL sinh ra trong `drizzle/`** trước khi apply
- [ ] `npm run db:migrate`
- [ ] Cập nhật type tương ứng trong `types/*.ts`
- [ ] Thêm vào projection của query nếu public cần đọc
- [ ] Thêm vào zod schema `lib/validations/*.ts` nếu admin sửa được
- [ ] Thêm field vào form admin
- [ ] Cập nhật `scripts/seed-data/*` nếu cần giá trị mặc định
- [ ] Ghi vào `01-db-schema.md` (bảng "Các bảng") — plan phải khớp với code

## Viết query mới — 2 rule cứng

```
lib/queries/*           →  LUÔN filter published = true  VÀ  notDeleted(table).  Có cache.
lib/queries/admin/*     →  KHÔNG cache. KHÔNG filter published (admin phải thấy draft).
                           VẪN filter notDeleted ở list mặc định.
```

Template query public:
```ts
/** Dedupe trong 1 render (generateMetadata + page + opengraph-image cùng gọi). */
export const getThingBySlug = cache(async (slug: string) => getThingBySlugCached(slug));

/** Cache xuyên request, invalidate bằng tag từ admin. */
const getThingBySlugCached = unstable_cache(
  async (slug: string) => { /* db.select(...).where(and(visible, eq(t.slug, slug))) */ },
  ["thing-by-slug"],
  { tags: [CACHE_TAGS.things], revalidate: 3600 },
);
```

3 điều dễ sai:
1. **`unstable_cache` key theo argument đã serialize** → đừng truyền cả object entity vào hàm cached
   (sẽ tạo 1 cache entry cho mỗi nội dung). Nếu signature public cần nhận object (vd
   `getRelatedNews(article)`), giữ wrapper nhận object rồi delegate sang inner function nhận primitive.
2. **JOIN sẵn tên danh mục** (`categoryName`) vào list query — component không async được và mỗi query
   Neon HTTP là 1 round-trip. **Không bao giờ N+1.**
3. Đặt tên hàm **giống hàm cũ trong `data/*.ts`** nếu đang thay thế nó → diff ở page tối thiểu.

## Cache invalidation — bước dễ quên nhất

Mỗi entity phải có 1 hàm trong `lib/cache.ts`, và hàm đó phải gọi **cả hai**:

```ts
export function revalidateThings() {
  revalidateTag(CACHE_TAGS.things);        // invalidate unstable_cache entry
  revalidatePath("/duong-dan-lien-quan");  // invalidate HTML ĐÃ PRERENDER
  revalidatePath("/thing/[slug]", "page"); // dạng [slug] -> invalidate MỌI instance
}
```

- `revalidateTag` **một mình không đủ** cho route prerender lúc build.
- Route dynamic phải dùng dạng `"/thing/[slug]", "page"` (không phải literal path) để invalidate cả
  404 đã cache của slug mới tạo.
- **Đổi category → `revalidatePath("/", "layout")`** vì Header/Footer render danh mục ở mọi trang.

## Migration

- **Luôn `db:generate` + đọc SQL, rồi mới `db:migrate`.** Không dùng `db:push` cho thay đổi thật
  (nó không sinh file migration → mất history, và Netlify không có gì để apply).
- Commit file trong `drizzle/`.
- Migration không đảo ngược được (rename/drop cột) → nếu bảng đã có dữ liệu production, làm 2 bước:
  thêm cột mới + backfill, rồi PR sau mới drop cột cũ.

## Sau khi xong

- [ ] `npx tsc --noEmit` xanh
- [ ] `npm run db:studio` → mắt thấy dữ liệu đúng
- [ ] Test invalidation: sửa 1 record trong `/admin` → reload trang public → **phải thấy đổi**
- [ ] Cập nhật `01-db-schema.md` nếu schema đổi, và `PROGRESS.md`

## Bẫy đã biết

- **Driver Neon HTTP không có `db.transaction()`** — chỉ `db.batch()`. Đừng ngầm giả định.
- **Neon free tier auto-suspend sau ~5 phút idle** → query đầu 300–900ms. Không thêm retry.
- **`next build` cần `DATABASE_URL`** (vì `generateStaticParams` query DB) — kể cả trên CI/preview.
- Slug đã soft-delete **vẫn chiếm chỗ** unique → tạo lại cùng tên ra `-2`. Đúng như thiết kế.
- `uniqueSlug()` là **bắt buộc** ở cả create và edit: bỏ dấu tiếng Việt làm "Trà đào" và "Tra dao"
  collapse cùng slug.
