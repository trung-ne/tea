# DD-DATA-001 — Schema tổng thể (11 bảng, giá theo size, khuyến mãi)

| | |
|---|---|
| **Mã DD** | DD-DATA-001 |
| **Loại** | Thêm bảng (toàn bộ schema giai đoạn 2, lần migrate đầu tiên) |
| **Bảng liên quan** | Toàn bộ 11 bảng mới |
| **Version / Ngày** | 1.0 · 2026-08-01 |
| **Truy vết** | `.claude/plans/demo-tea-admin/01-db-schema.md` (toàn bộ) |
| **Trạng thái** | Draft |

## 0. Open Question

| # | Câu hỏi | Người chốt | Ảnh hưởng nếu chưa chốt |
|---|---|---|---|
| Q1 | Seed production dùng data demo hay nhập thật ngay? | Chủ dự án, trước Bước 3/go-live | Không chặn migration, chỉ ảnh hưởng `scripts/seed.ts` chạy với data nào |
| Q2 | Giá thật đầy đủ cho toàn bộ menu (mới có 1 ảnh mẫu) | Chủ dự án | Chặn seed data đầy đủ, không chặn migration |
| Q3 | Xoá `pnpm-lock.yaml`/`pnpm-workspace.yaml`? | Chủ dự án | Không liên quan schema, chặn Bước 1 |

## 1. Lý do thay đổi

**Vấn đề hiện tại**: Toàn bộ nội dung (sản phẩm, tin tức, cửa hàng, FAQ) nằm trong `data/*.ts` — sửa
nội dung phải sửa code + deploy. Không có nơi lưu lead khách hàng. Giá sản phẩm hiện là 1 số duy nhất
(`Product.price: number`) trong khi menu thật (ảnh do người dùng cung cấp) có 3 dạng giá khác nhau.
Khuyến mãi ("MUA 5 TẶNG 1") đang là nội dung tĩnh không sửa được.

**Vì sao phải đổi schema** (không giải quyết được ở tầng query/app): Đây là lần đầu đưa DB vào dự án
— không có schema cũ để tương thích ngược. `product_variants` bắt buộc phải là bảng riêng vì 2 cột cố
định (`price_l`/`price_xl`) sai mô hình ngay từ ngày đầu (có món không có size — xem mục 2.3).

> ⚠️ Đã kiểm `08-rui-ro-va-follow-up.md` Phần C: **không** có quyết định "giữ static" nào áp dụng cho
> phạm vi DD này. `data/about.ts`/`data/franchise.ts` giữ static là quyết định **riêng**, không liên
> quan tới 11 bảng dưới đây.

## 2. Thiết kế schema

### 2.1 Tổng quan 11 bảng

| Bảng | Business key | Soft delete | FK con `onDelete` |
|---|---|---|---|
| `product_categories` | `slug` | Không (bảo vệ bằng FK restrict) | — |
| `products` | `slug` | **Có** | `category_id` restrict |
| **`product_variants`** *(mới)* | `(product_id, size_label)` | **Không** — xoá thật | `product_id` **cascade** *(ngoại lệ có chủ đích)* |
| `news_categories` | `slug` | Không | — |
| `news_articles` | `slug` | **Có** | `category_id` restrict |
| `stores` | `slug` | **Có** | — |
| `faq_categories` | `slug` | Không | — |
| `faqs` | — | **Có** | `category_id` set null |
| **`promotions`** *(mới)* | `slug` | **Có** | — |
| `contact_submissions` | `submission_id` | Không (dữ liệu gốc) | — |
| `admin_users` | `email` | Không (`is_active`) | — |

Quy ước dùng chung: PK `integer().generatedAlwaysAsIdentity()`, cột thứ tự tên `sort_order` (field TS
vẫn là `order`), `timestamps()` factory cho `created_at`/`updated_at`.

### 2.2 Cột mới / bảng mới — chi tiết

**`products`** (sửa so với thiết kế ban đầu — bỏ cột `price`):
```ts
export const products = pgTable("products", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  slug: varchar("slug", { length: 120 }).notNull(),
  name: varchar("name", { length: 200 }).notNull(),
  nameEn: varchar("name_en", { length: 200 }),
  categoryId: integer("category_id").notNull()
    .references(() => productCategories.id, { onDelete: "restrict" }),
  shortDescription: text("short_description").notNull().default(""),
  description: text("description"),
  imageUrl: text("image_url"),
  featured: boolean("featured").notNull().default(false),
  isHot: boolean("is_hot").notNull().default(false),
  published: boolean("published").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  ...timestamps(),
}, (t) => [
  unique("products_slug_key").on(t.slug),
  index("products_category_idx").on(t.categoryId, t.sortOrder),
]);
```

**`product_variants`** *(bảng mới — xem lý do đầy đủ ở mục 2.3)*:
```ts
export const productVariants = pgTable("product_variants", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  productId: integer("product_id").notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  sizeLabel: varchar("size_label", { length: 20 }).notNull().default(""),
  price: integer("price").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  ...timestamps(),
}, (t) => [
  unique("product_variants_product_size_key").on(t.productId, t.sizeLabel),
  index("product_variants_product_idx").on(t.productId, t.sortOrder),
]);
```

**`promotions`** *(bảng mới — xem lý do đầy đủ ở mục 2.4)*:
```ts
export const promotions = pgTable("promotions", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  slug: varchar("slug", { length: 120 }).notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  badgeText: varchar("badge_text", { length: 60 }),
  description: text("description"),
  imageUrl: text("image_url"),
  linkUrl: text("link_url"),
  startsAt: date("starts_at", { mode: "string" }),
  endsAt: date("ends_at", { mode: "string" }),
  showOnHome: boolean("show_on_home").notNull().default(true),
  showOnProducts: boolean("show_on_products").notNull().default(false),
  published: boolean("published").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  ...timestamps(),
}, (t) => [
  unique("promotions_slug_key").on(t.slug),
  index("promotions_active_idx").on(t.published, t.startsAt, t.endsAt),
  index("promotions_placement_idx").on(t.showOnHome, t.showOnProducts, t.sortOrder),
]);
```

**`stores`** (thêm so với ban đầu):
```ts
code: varchar("code", { length: 40 }),   // "Cơ sở 26"
```

### 2.3 Vì sao `product_variants` là bảng riêng, không phải 2 cột

Ảnh menu thật cho thấy **3 dạng giá**, không phải 2 size cố định như giả định ban đầu:

| Dạng | Ví dụ | Số mức giá |
|---|---|---|
| L + XL | Trà Sữa Gia Gia: 26 / 32 | 2 |
| Chỉ L | Trà Bí Đao Latte: 35 | 1, có nhãn |
| Không size | Cà Phê Đen: 18; Topping: Extra | 1, không nhãn |

2 cột `price_l`/`price_xl` sai ngay hôm nay: "Cà Phê Đen" không có size L thật, nhồi vào `price_l` là
nói dối dữ liệu. Bảng variant biểu diễn đúng cả 3 dạng và mở rộng size mới (M, size Tết…) không cần
migration.

**`onDelete: "cascade"` là ngoại lệ có chủ đích** so với rule "không bao giờ cascade" (rule đó áp dụng
cho quan hệ category→children, nơi con có đời sống độc lập). Variant không tồn tại độc lập, không được
tham chiếu từ đâu khác — xoá product mà để variant mồ côi là sai.

### 2.4 Vì sao `promotions` có CRUD (đổi quyết định so với lúc đầu)

Lúc lên plan ban đầu (chưa có ảnh menu), quyết định là để khuyến mãi tĩnh trong `data/about.ts`.
Ảnh cho thấy khuyến mãi ("MUA 5 TẶNG 1", "Chúc mừng khai trương cơ sở 26"…) đổi liên tục theo từng
đợt/cơ sở — tần suất thay đổi cao hơn brand copy tĩnh (timeline, giá trị cốt lõi) nên đủ lý do có CRUD.

Phân biệt với news category `uu-dai-khuyen-mai` (đã có sẵn): `promotions` là badge/strip ngắn có thời
hạn hiện xuyên site; news category là bài viết dài. Hai thứ song song, `promotions.link_url` có thể
trỏ sang bài viết tương ứng.

## 3. Migration

| | |
|---|---|
| Lệnh | `npm run db:generate` → đọc SQL trong `drizzle/` → `npm run db:migrate` |
| Đảo ngược được? | Có (lần migrate đầu tiên, chưa có dữ liệu production) |
| Cần backfill? | Không |
| Downtime | Không |

## 4. Tác động lan toả

| Tầng | File | Cần sửa gì |
|---|---|---|
| Type | `types/product.ts` | `ProductVariant`, `Product` (bỏ `price`, thêm `priceFrom`/`priceTo`/`variantCount`), `ProductDetail` |
| Type | `types/promotion.ts` *(mới)* | `Promotion` |
| Query public | `lib/queries/products.ts` | Mọi hàm aggregate `product_variants` — xem mục 5 |
| Query public | `lib/queries/promotions.ts` *(mới)* | `getActivePromotions`, `getHomePromotions`, `getProductBadgePromotions`, `getPromotionBySlug`, `getAllPromotionSlugs` |
| Component | `components/shared/ProductCard.tsx` | Đổi `product.price.toLocaleString(...)` → hiển thị khoảng giá hoặc giá đơn (xem DD-ADM-001) |
| Component | `components/home/PromotionStrip.tsx` *(mới)* | |
| Seed | `scripts/seed-data/products.ts` | Đổi cấu trúc: `variants: [{sizeLabel, price}]` |
| Seed | `scripts/seed-data/promotions.ts` *(mới)* | |
| Cache | `lib/cache.ts` | `revalidateProducts()` không đổi tên nhưng logic bên trong cần theo variant; thêm `revalidatePromotions()` |
| SEO | `lib/seo/schema.ts` | Product: `AggregateOffer` khi `variantCount > 1`, `Offer` khi = 1 |
| Sitemap | `app/sitemap.ts` | Thêm `/khuyen-mai` + promotion slug `active` |
| Plan | `01-db-schema.md` | Đã cập nhật cùng lúc với DD này |

## 5. Query mới — `DB`

| Mã | Hàm | Logic | Cache tag | round-trip |
|---|---|---|---|---|
| DB01 | `getProductsByCategory` | `JOIN product_categories` + `LEFT JOIN product_variants` + `GROUP BY` lấy `MIN/MAX(price)` | `products` | 1 |
| DB02 | `getProductBySlug` | Như trên + `json_agg` toàn bộ variant cho detail | `products` | 1 |
| DB03 | `getActivePromotions` | `WHERE published AND deleted_at IS NULL AND (starts_at IS NULL OR starts_at <= CURRENT_DATE) AND (ends_at IS NULL OR ends_at >= CURRENT_DATE)` | `promotions` | 1 |

**Không denormalize `price_from` vào `products`** — aggregate trong 1 query đã đủ nhanh ở quy mô vài
trăm sản phẩm; denormalize thêm 1 nguồn bug (quên đồng bộ khi sửa variant).

## 6. Hiệu năng

| Tiêu chí | Giá trị |
|---|---|
| Index phục vụ aggregate | `product_variants_product_idx (product_id, sort_order)` |
| N+1? | Không — 1 query JOIN + GROUP BY cho cả list |
| Cột lớn ở list view | `products.description` (markdown) **không** đưa vào SELECT ở list |

## 7. Rollback

| Bước | Cách rollback |
|---|---|
| Chưa có dữ liệu production | `drizzle-kit` migration xuống bằng cách xoá file migration + `db:generate` lại từ schema cũ (chỉ áp dụng trước go-live) |

## 8. Verify sau khi migrate

- [ ] `npm run db:studio` → 11 bảng hiện đủ, đúng cột
- [ ] `npx tsc --noEmit` xanh
- [ ] `npm run build` xanh (cần `DATABASE_URL`)
- [ ] Insert tay 1 product + 2 variant → query aggregate trả đúng `MIN`/`MAX`
- [ ] Insert 1 promotion với `endsAt` = hôm qua → `getActivePromotions()` không trả về nó
- [ ] Seed chạy lại được: `npm run db:seed`
- [ ] `01-db-schema.md` khớp với schema thật (đã cập nhật cùng DD này)
