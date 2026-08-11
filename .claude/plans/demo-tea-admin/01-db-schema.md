# 01 — Phase 1: DB schema & data layer

## Quy ước schema

- PK: `integer("id").primaryKey().generatedAlwaysAsIdentity()` — surrogate int, không uuid (không có
  distributed write, nội dung vốn public nên không có bề mặt ID-guessing).
- Business key: `slug` + `unique()`. Admin URL dùng `id` (`/admin/tin-tuc/12`) nên đổi slug không làm
  vỡ tab đang mở dở.
- Cột tên `sort_order` (không phải `order` — từ khoá SQL, tuy Drizzle quote được nhưng psql/SQL tay sẽ
  luôn phải quote). **Field TS vẫn là `order`** trong projection để `types/product.ts` không đổi.
- `timestamps()` là **factory function**, không phải object literal chia sẻ — Drizzle column builder là
  mutable, dùng chung 1 object cho nhiều bảng sẽ lỗi.

```ts
const timestamps = () => ({
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
    .$onUpdate(() => new Date()),
});
```

## Các bảng

| Bảng | Ghi chú thiết kế |
|---|---|
| `product_categories` | `slug`, `name`, `description`, `sort_order`, `published`, `image_url` nullable |
| `products` | `category_id` FK `onDelete:"restrict"`, `name` + **`name_en` nullable** (menu song ngữ), `short_description`, `description` (markdown), `featured`, **`is_hot`** (badge 🔥), `published`, `sort_order`, `image_url` nullable, `deleted_at`. **KHÔNG còn cột `price`** — xem `product_variants` |
| **`product_variants`** | **MỚI** — giá theo size. Xem mục 2.1 |
| **`promotions`** | **MỚI** — khuyến mãi động, có CRUD. Xem mục 2.2 |
| `news_categories` | `slug`, `name`, `sort_order`, `published` |
| `news_articles` | `content text` (markdown), `excerpt`, `published_at date({mode:"string"})`, `published`, `cover_image_url` nullable, `deleted_at` |
| `stores` | `slug`, `name`, **`code` nullable** ("Cơ sở 26"), `province varchar(100)` + index, `address`, `phone`, `map_url`, `latitude`/`longitude`/`opening_hours` nullable, `image_url` nullable, `published`, `sort_order`, `deleted_at` |
| `faq_categories` | `slug`, `name`, `sort_order` |
| `faqs` | `question`, `answer` (markdown), `category_id` nullable `onDelete:"set null"`, `show_on_franchise boolean`, `published`, `sort_order`, `deleted_at` |
| `contact_submissions` | xem mục 2.3 |
| `admin_users` | xem `03-auth.md` |

Tổng: **11 bảng** (9 ban đầu + `product_variants` + `promotions`).

---

## 2.1 `product_variants` — giá theo size

### Vì sao là bảng riêng, không phải 2 cột `price_l` / `price_xl`

Menu thật của Oolong Gia Gia có **3 dạng giá khác nhau ngay từ ngày đầu**, không phải rủi ro tương lai:

| Dạng | Ví dụ từ menu | Số giá |
|---|---|---|
| L + XL | `Trà Sữa Gia Gia` 26 / 32 | 2 |
| Chỉ L | `Trà Bí Đao Latte` 35 *(mục "Latte Gia Gia" chỉ có cột L)* | 1 |
| Không có size | `Cà Phê Đen` 18 · `Topping` (Extra) | 1, không nhãn size |

→ 2 cột cố định đã sai mô hình **từ hôm nay**: `Cà Phê Đen` phải nhồi vào `price_l` (nói dối — nó không
có size L), và mục Latte để `price_xl = NULL` trong khi bản chất là "không bán size XL" chứ không phải
"chưa nhập giá". Bảng variant biểu diễn đúng cả 3 dạng, và thêm size mới (M, size Tết…) không cần migration.

**Giá phải trả**: form admin cần widget repeater (thêm/xoá dòng size) thay vì 2 input, và list query cần
aggregate. Đã tính vào `04-admin-crud.md`.

### Schema

```ts
export const productVariants = pgTable(
  "product_variants",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    productId: integer("product_id")
      .notNull()
      // CASCADE là ĐÚNG ở đây (ngoại lệ có chủ đích so với rule "không bao giờ cascade"):
      // variant không tồn tại độc lập, nó là phần thân của product. Xoá product mà để lại
      // variant mồ côi là sai. Khác hoàn toàn với category -> products (con có đời sống riêng).
      .references(() => products.id, { onDelete: "cascade" }),
    /** "L" | "XL" | "" (không size) | "Extra" (topping). Tự do để brand thêm size mới. */
    sizeLabel: varchar("size_label", { length: 20 }).notNull().default(""),
    /** VND, số nguyên */
    price: integer("price").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    ...timestamps(),
  },
  (t) => [
    unique("product_variants_product_size_key").on(t.productId, t.sizeLabel),
    index("product_variants_product_idx").on(t.productId, t.sortOrder),
  ],
);
```

### Quy tắc nghiệp vụ
- **Mỗi product phải có ≥1 variant.** Không có variant = không có giá = không hiển thị được.
  Enforce ở tầng zod (`variants: z.array(...).min(1)`), **không** ở DB (Postgres không có constraint
  "phải có con" mà không dùng trigger).
- `size_label` rỗng `""` nghĩa là **món không có size** → UI hiện đúng 1 giá, không hiện nhãn size.
- Không soft delete cho bảng này — xoá variant là xoá thật (nó là phần thân của product; product mới
  có `deleted_at`).

### Đọc giá ở list view — 1 round-trip, không N+1

```sql
SELECT p.*, c.slug AS category_slug, c.name AS category_name,
       MIN(v.price) AS price_from,
       MAX(v.price) AS price_to,
       COUNT(v.id)  AS variant_count
FROM products p
JOIN product_categories c ON c.id = p.category_id
LEFT JOIN product_variants v ON v.product_id = p.id
WHERE p.published AND p.deleted_at IS NULL
GROUP BY p.id, c.slug, c.name
ORDER BY p.sort_order, p.id
```

**Không denormalize `price_from` vào bảng `products`** — aggregate trong cùng 1 query đã đủ nhanh ở quy
mô này (≤ vài trăm sản phẩm), còn cột denormalize thì phải đồng bộ mỗi lần sửa variant → nguồn bug.

Detail view cần đủ danh sách size → dùng `json_agg` trong cùng query:
```sql
COALESCE(json_agg(json_build_object('sizeLabel', v.size_label, 'price', v.price)
         ORDER BY v.sort_order) FILTER (WHERE v.id IS NOT NULL), '[]') AS variants
```

### Hiển thị
| Trường hợp | Hiển thị |
|---|---|
| 1 variant, `size_label = ""` | `18.000đ` |
| 1 variant, có nhãn | `35.000đ` *(nhãn size hiện ở detail, không hiện ở card)* |
| ≥2 variant | Card: `26.000 – 32.000đ` · Detail: bảng từng size |
| 0 variant *(dữ liệu lỗi)* | Card: `Liên hệ` — **không** crash, không hiện `NaN` |

### Type
```ts
// types/product.ts
export type ProductVariant = { sizeLabel: string; price: number };
export type Product = {
  slug: string; name: string; nameEn?: string | null; categorySlug: string;
  shortDescription: string; featured?: boolean; isHot?: boolean;
  imageUrl?: string | null;
  priceFrom: number | null; priceTo: number | null; variantCount: number;
};
export type ProductDetail = Product & { description: string | null; variants: ProductVariant[] };
```
> ⚠️ `Product.price: number` **bị xoá**. Mọi chỗ dùng `product.price` phải đổi:
> `components/shared/ProductCard.tsx:37`, `app/(public)/san-pham/[slug]/page.tsx`, `generateMetadata`
> của product detail, JSON-LD `offers`, `scripts/seed-data/products.ts`.

---

## 2.2 `promotions` — khuyến mãi động (có CRUD)

Khuyến mãi ("MUA 5 TẶNG 1", "Chúc mừng khai trương cơ sở 26"…) là **thông tin thương mại đổi liên tục**
→ phải sửa được từ admin, không phải sửa code. Đây là entity thứ 6 có CRUD đầy đủ.

```ts
export const promotions = pgTable(
  "promotions",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    slug: varchar("slug", { length: 120 }).notNull(),
    title: varchar("title", { length: 200 }).notNull(),
    /** Text ngắn hiện trên badge/strip, vd "MUA 5 TẶNG 1" */
    badgeText: varchar("badge_text", { length: 60 }),
    /** Mô tả dài (markdown) cho trang /khuyen-mai */
    description: text("description"),
    imageUrl: text("image_url"),
    /** Link tới bài viết / trang chi tiết, nullable */
    linkUrl: text("link_url"),
    /** NULL = không giới hạn thời gian */
    startsAt: date("starts_at", { mode: "string" }),
    endsAt: date("ends_at", { mode: "string" }),
    /** Chỗ hiển thị — 1 khuyến mãi có thể hiện ở nhiều nơi */
    showOnHome: boolean("show_on_home").notNull().default(true),
    showOnProducts: boolean("show_on_products").notNull().default(false),
    published: boolean("published").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    ...timestamps(),
  },
  (t) => [
    unique("promotions_slug_key").on(t.slug),
    index("promotions_active_idx").on(t.published, t.startsAt, t.endsAt),
    index("promotions_placement_idx").on(t.showOnHome, t.showOnProducts, t.sortOrder),
  ],
);
```

### Điều kiện "đang chạy" — dùng chung 1 helper, không copy điều kiện

```ts
// lib/queries/promotions.ts
const active = and(
  eq(promotions.published, true),
  isNull(promotions.deletedAt),
  or(isNull(promotions.startsAt), lte(promotions.startsAt, sql`CURRENT_DATE`)),
  or(isNull(promotions.endsAt),   gte(promotions.endsAt,   sql`CURRENT_DATE`)),
);
```
Exports: `getActivePromotions()`, `getHomePromotions()`, `getProductBadgePromotions()`,
`getPromotionBySlug(slug)`, `getAllPromotionSlugs()`.

> ⚠️ Điều kiện có `CURRENT_DATE` → cache **phải** có `revalidate` ngắn hơn 1 ngày, nếu không khuyến mãi
> hết hạn vẫn hiện. Dùng `revalidate: 3600` như các query khác là đủ (tệ nhất trễ 1 giờ), **và** admin
> sửa thì `revalidatePromotions()` làm mới ngay. Ghi rõ vào DD.

### Nơi hiển thị
| Nơi | Điều kiện | Component |
|---|---|---|
| Trang chủ | `show_on_home` | `components/home/PromotionStrip.tsx` (mới) |
| Card + detail sản phẩm | `show_on_products` | badge dùng `badge_text` |
| `/khuyen-mai` (trang public **mới**) | tất cả `active` | list + detail theo `slug` |

`/khuyen-mai` là route public mới → cần metadata + vào `sitemap.ts` + breadcrumb (xem `06-seo.md`).

### Phân biệt với danh mục tin tức `uu-dai-khuyen-mai`
| | `promotions` | News category `uu-dai-khuyen-mai` |
|---|---|---|
| Mục đích | Badge/strip ngắn, có thời hạn, hiện xuyên site | Bài viết dài kể về chương trình |
| Có `badge_text` | Có | Không |
| Có `starts_at`/`ends_at` | Có | Không (chỉ `published_at`) |
| Hiện trên card sản phẩm | Có | Không |

Hai thứ **song song, không thay thế nhau**. `promotions.link_url` có thể trỏ tới bài viết tương ứng.

---

## 2.3 `contact_submissions`

Tất cả bảng có `created_at`/`updated_at`. `updated_at` dùng cho `lastModified` trong sitemap.

### Quyết định thiết kế cần giữ nguyên

**`news_articles.content` là `text` markdown, KHÔNG phải `jsonb`/`text[]`.**
- Không `jsonb`/`text[]`: admin editor sẽ phải là widget repeater từng đoạn (thêm/xoá/đổi thứ tự) — công
  sức lớn, không lợi ích gì cho người viết, và không gõ được bullet list hay link.
- Không HTML/rich-text: cần WYSIWYG dependency + sanitisation, ngoài phạm vi.
- Editor: 1 `<Textarea rows={20}>`. **1 dòng trống = 1 đoạn.**
- **Page không phải đổi**: query layer trả về `content: string[]` bằng cách split, nên
  `app/(public)/tin-tuc/[slug]/page.tsx` giữ nguyên `article.content.map(...)`. Admin nhận
  `contentMarkdown` (cột thô).

```ts
// lib/content.ts
/** "đoạn một\n\nđoạn hai" -> ["đoạn một", "đoạn hai"] */
export function toParagraphs(markdown: string): string[] {
  return markdown.split(/\r?\n\s*\r?\n/).map((p) => p.trim()).filter(Boolean);
}
```

**`published_at` là `date({ mode: "string" })`** → trả về đúng `"YYYY-MM-DD"`, nên
`NewsArticle.publishedAt: string` và `new Date(article.publishedAt).toLocaleDateString("vi-VN")` trong
`components/shared/NewsCard.tsx` chạy y như cũ.

**`published` là `boolean`, không phải status enum.** Chỉ cần 2 trạng thái; boolean index tốt, `where`
đơn giản. Draft = `published: false`. Lên lịch = `published_at` tương lai + filter `<= CURRENT_DATE`
(đã đặt sẵn ở query layer nên có sẵn miễn phí).

**`stores.province` là free text `varchar(100)` + index, không lookup table.** 63 tỉnh, giá trị đã là
string hiển thị (`"TP. Hồ Chí Minh"`), filter public chỉ cần `SELECT DISTINCT province`, và VN đang sáp
nhập tỉnh nên bảng lookup tĩnh là gánh nặng. Admin dùng `ProvinceCombobox` (`Popover` + `Command`)
pre-populate từ giá trị distinct nhưng cho nhập mới — được ergonomics của lookup mà không cần join.

**`faq_categories` giữ lại.** `/hoi-dap` với 15–25 Q&A đọc dễ hơn nhiều khi nhóm theo heading, và nhóm
Accordion map 1:1 với category. Việc tái dùng trên `/nhuong-quyen` chạy bằng `faqs.show_on_franchise`
(boolean) **chứ không bằng category** → 1 FAQ xuất hiện được ở cả 2 chỗ mà không nhân bản dữ liệu.

**Pseudo-category `"san-pham-noi-bat"` KHÔNG là row DB.** Khai trong `lib/constants.ts` là
`FEATURED_CATEGORY` và `getProductCategories()` prepend vào. Nếu là row DB thì admin có thể sửa/xoá 1 row
"ma" không có sản phẩm nào → vỡ `/san-pham` âm thầm. Giữ như vậy cũng làm
`generateStaticParams`'s `.filter((c) => c.slug !== "san-pham-noi-bat")` hiện tại vẫn đúng (thành dư
thừa nhưng vô hại).

**FK on delete**: `restrict` cho `products.category_id` và `news_articles.category_id` — chặn xoá kèm
message rõ ràng tốt hơn là orphan hoặc cascade mất 8 sản phẩm vì 1 click. `faqs.category_id` nullable
`set null` (FAQ không nhóm hiện dưới heading "Khác").

### `contact_submissions`

```ts
formType: submissionFormEnum("form_type").notNull(),   // contact|quote|consultation|franchise
name, phone,  email nullable, address nullable, note nullable,
productName    nullable,   // chỉ formType = 'quote'
province, model, budget, area  nullable,   // chỉ formType = 'franchise'
sourcePage     nullable,   // "/san-pham/tra-sua-nuong" — sales biết lead đến từ đâu
submissionId   text notNull unique,        // idempotency, xem 05-form-netlify.md
ip             nullable,   userAgent nullable,
status: submissionStatusEnum("status").notNull().default("new"),  // new|contacted|done
adminNote      nullable,   // ghi chú nội bộ khi follow up
netlifySynced  boolean notNull default false,
```
Index: `(status, created_at desc)`, `(created_at desc)`, `(form_type)`.
**Không** soft delete bảng này — lead là dữ liệu gốc, xoá thật khi cần theo yêu cầu GDPR/khách.

## Giới hạn độ dài & validate — bảng chuẩn (nguồn duy nhất)

DD, zod schema, form admin và test case **đều lấy số từ bảng này**. Đổi số ở đây thì phải đổi cả
`lib/db/schema.ts`, `lib/validations/*.ts`, và `.claude/skills/test-case/references/boundary-values.md`.

### Cột DB (`varchar` length)
| Bảng | Cột | Length | Ghi chú |
|---|---|---|---|
| `product_categories` | `slug` / `name` | 120 / 160 | |
| `products` | `slug` / `name` | 120 / 200 | |
| `news_categories` | `slug` / `name` | 120 / 160 | |
| `news_articles` | `slug` / `title` | 160 / 250 | title dài hơn vì tiêu đề bài viết dài |
| `stores` | `slug` / `name` / `province` / `phone` | 120 / 200 / 100 / 32 | |
| `faq_categories` | `slug` / `name` | 120 / 160 | `faqs.question`/`answer` là `text`, không giới hạn |
| `contact_submissions` | `name` / `phone` / `email` / `product_name` / `source_page` | 200 / 32 / 255 / 200 / 255 | |
| `admin_users` | `email` / `name` | 255 / 160 | |

Cột `text` (không giới hạn ở DB, giới hạn ở tầng zod): `description`, `short_description`, `excerpt`,
`content`, `answer`, `address`, `note`, `admin_note`, mọi `*_image_url`, `map_url`.

### Validate zod — nội dung admin
| Field | Bắt buộc | Min | Max | Rule thêm | Message |
|---|---|---|---|---|---|
| `title` (news) | Có | 5 | 250 | trim trước khi đếm | `Tiêu đề tối thiểu 5 ký tự` |
| `slug` | Không | — | 160 | `^[a-z0-9-]*$`; rỗng → sinh từ title | `Slug chỉ gồm chữ thường, số và dấu gạch ngang` |
| `excerpt` | Không | — | 500 | default `""` | `Mô tả ngắn tối đa 500 ký tự` |
| `content` (news) | Có | 20 | — | markdown | `Nội dung tối thiểu 20 ký tự` |
| `publishedAt` | Có | — | — | `^\d{4}-\d{2}-\d{2}$` | `Ngày không hợp lệ (YYYY-MM-DD)` |
| `categoryId` | Có | 1 | — | `z.coerce.number().int().positive()` | `Vui lòng chọn danh mục` |
| `name` (product) | Có | 2 | 200 | | `Vui lòng nhập tên sản phẩm` |
| `nameEn` (product) | Không | — | 200 | | |
| `shortDescription` | Không | — | 500 | | |
| `variants` (product) | Có | **1 phần tử** | 10 phần tử | mảng; `size_label` không trùng nhau | `Cần ít nhất 1 mức giá` / `Size bị trùng` |
| `variants[].sizeLabel` | Không | — | 20 | `""` = không có size | |
| `variants[].price` | Có | 0 | 100.000.000 | `z.coerce.number().int()`, VND không phân số | `Giá không hợp lệ` |
| `title` (promotion) | Có | 5 | 200 | | `Tiêu đề tối thiểu 5 ký tự` |
| `badgeText` (promotion) | Không | — | 60 | ngắn để vừa badge | `Text badge tối đa 60 ký tự` |
| `description` (promotion) | Không | — | — | markdown | |
| `linkUrl` (promotion) | Không | — | — | URL hoặc path nội bộ bắt đầu `/`, hoặc `""` | `Link không hợp lệ` |
| `startsAt` / `endsAt` (promotion) | Không | — | — | `^\d{4}-\d{2}-\d{2}$`; nếu có cả 2 thì `endsAt >= startsAt` | `Ngày kết thúc phải sau ngày bắt đầu` |
| `code` (store) | Không | — | 40 | vd `Cơ sở 26` | |
| `question` (faq) | Có | 5 | — | | `Câu hỏi tối thiểu 5 ký tự` |
| `answer` (faq) | Có | 10 | — | | `Câu trả lời tối thiểu 10 ký tự` |
| `province` (store) | Có | 2 | 100 | | `Vui lòng nhập tỉnh/thành` |
| `address` (store) | Có | 5 | 500 | | `Vui lòng nhập địa chỉ` |
| `*ImageUrl` | Không | — | — | URL hoặc `""` | `URL ảnh không hợp lệ` |

### Validate zod — form khách (lead)
| Field | Bắt buộc | Min | Max | Rule thêm | Message |
|---|---|---|---|---|---|
| `name` | Có | 2 | 120 | | `Vui lòng nhập họ tên` |
| `phone` | Có | 9 | 20 | `^[0-9+()\s.-]+$` | `Số điện thoại không hợp lệ` |
| `email` | Không | — | 255 | `""` hoặc `z.email()` | `Email không hợp lệ` |
| `productName` (quote) | Có | 2 | 200 | | `Vui lòng nhập tên sản phẩm/dịch vụ` |
| `province` (franchise) | Có | 2 | 100 | free text | `Vui lòng nhập tỉnh/thành` |
| `note` / `address` | Không | — | 1000 | | |
| `sourcePage` | Không | — | 300 | ẩn, tự điền | *(400, không hiện cho user)* |
| `submissionId` | Có | — | — | `z.uuid()` | *(400 `Dữ liệu không hợp lệ.`)* |

### Ngưỡng hệ thống
| Ngưỡng | Giá trị | Nguồn |
|---|---|---|
| `newPassword` | ≥ 10 ký tự | `03-auth.md` |
| `AUTH_SECRET` | ≥ 32 ký tự | `03-auth.md` |
| Session maxAge | 12h | `03-auth.md` |
| Đăng nhập sai → khoá | 5 lần → 15 phút | `03-auth.md` |
| bcrypt cost | 11 | `03-auth.md` |
| Time-trap form | 3.000ms | `05-form-netlify.md` |
| Rate limit lead | 5 / IP / 10 phút | `05-form-netlify.md` |
| Upload ảnh | ≤ 4MB (4.194.304 byte) | `04b-upload-anh.md` |
| `unstable_cache` revalidate | 3600s | mục Caching bên trên |
| `PAGE_SIZE` sản phẩm | 8 | code hiện có `ProductsListing.tsx` |
| `getLatestNews` / `getRelatedProducts` / `getRelatedNews` | 4 / 4 / 3 | code hiện có |
| JSON-LD `headline` | ≤ 110 ký tự | `06-seo.md` |

## Soft delete

Áp dụng cho **5 bảng nội dung chính**: `products`, `news_articles`, `stores`, `faqs`, `promotions`.
**Không** áp dụng cho: category (ít, xoá thật được vì đã có FK restrict bảo vệ), `admin_users`
(dùng `is_active`), `contact_submissions` (xem trên), **`product_variants`** (là phần thân của product,
xoá thật — product mới có `deleted_at`).

```ts
deletedAt: timestamp("deleted_at", { withTimezone: true }),   // nullable
```

- Helper dùng chung, **bắt buộc dùng để không quên ở 1 file nào**:
  ```ts
  // lib/db/helpers.ts
  import { isNull } from "drizzle-orm";
  export const notDeleted = <T extends { deletedAt: PgColumn }>(t: T) => isNull(t.deletedAt);
  ```
- Mọi query public **và** list-admin thêm điều kiện này.
- "Xoá" trong admin = `UPDATE ... SET deleted_at = now()`, **không** `DELETE`.
- Khôi phục: tuỳ chọn màn hình `/admin/thung-rac`, hoặc chỉ cần sửa tay trong `db:studio` khi cần
  (đủ cho rủi ro thực tế: 1 admin click nhầm).
- **Slug vẫn unique trên toàn bảng kể cả row đã xoá mềm.** Nghĩa là slug cũ chiếm chỗ vĩnh viễn và tạo
  lại nội dung cùng tên sẽ ra `slug-2`. Cố tình chọn vậy: partial index `WHERE deleted_at IS NULL` phức
  tạp hơn mức cần thiết. Đã ghi ở `08` mục #15.

## `lib/db/index.ts`

```ts
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("DATABASE_URL chưa được cấu hình. Xem .env.example và tạo file .env.");
}
// neon-http: 1 request HTTPS stateless mỗi query, không pool, không lifecycle cần quản lý.
export const db = drizzle({ client: neon(url), schema });
```

Cố ý **không** try/catch và **không** lazy proxy: thiếu `DATABASE_URL` phải fail build ầm ĩ với message
tiếng Việt, không phải fail âm thầm lúc runtime.

**Driver HTTP không có `db.transaction()`** — chỉ có `db.batch()`. Không mutation nào trong plan cần
transaction đa câu lệnh; nếu sau này cần (vd sắp xếp lại toàn bộ danh mục) thì dùng `db.batch()`, hoặc
đổi riêng path đó sang `drizzle-orm/neon-serverless` + WebSocket `Pool`. **Đừng ngầm giả định
`transaction()` chạy được.**

## Query layer — `lib/queries/*.ts`

**Giữ đúng tên hàm cũ của `data/*.ts` nhưng async**, để diff ở page tối thiểu:

| File | Exports |
|---|---|
| `lib/queries/products.ts` | `getProductCategories`, `getProductCategoryBySlug`, `getFeaturedProducts`, `getProductsByCategory`, `getProductBySlug`, `getRelatedProducts`, `getAllProductSlugs` — **tất cả đều aggregate `product_variants`** (xem mục 2.1) |
| `lib/queries/news.ts` | `getNewsCategories`, `getNewsByCategory`, `getLatestNews(n)`, `getNewsBySlug`, `getRelatedNews`, `getAllNewsSlugs` |
| `lib/queries/stores.ts` | `getStores`, `getProvinces`, `getStoresByProvince`, `getStoreCount` |
| `lib/queries/faqs.ts` | `getFaqGroups`, `getFranchiseFaqs` |
| **`lib/queries/promotions.ts`** | `getActivePromotions`, `getHomePromotions`, `getProductBadgePromotions`, `getPromotionBySlug`, `getAllPromotionSlugs` — dùng chung điều kiện `active` (mục 2.2) |
| `lib/queries/admin/*.ts` | `listNews()`, `getNewsById(id)`, `listSubmissions(filter)`, `listPromotions()`, `getProductWithVariants(id)`, … |

**2 rule cứng:**
1. `lib/queries/*` (public) **luôn** filter `published = true` **và** `notDeleted(...)`.
2. `lib/queries/admin/*` **không cache** và **không filter** `published` (admin phải thấy draft), nhưng
   **vẫn filter** `notDeleted` ở list mặc định.

Thay thế cho các mảng bare mà page đang import:
- `PRODUCTS.map(p => ({slug}))` trong `generateStaticParams` → `getAllProductSlugs()`
- `NEWS_ARTICLES` trong `generateStaticParams` → `getAllNewsSlugs()`
- `NEWS_ARTICLES.slice(0, 4)` trong `NewsPreview` → `getLatestNews(4)`
- `STORES.length` → `getStoreCount()`
- `PRODUCT_CATEGORIES` / `NEWS_CATEGORIES` → `getProductCategories()` / `getNewsCategories()`

### Denormalize `categoryName` bằng JOIN
`components/shared/NewsCard.tsx` hiện tự tìm tên danh mục trong `NEWS_CATEGORIES`. Nó không async được.
Giải: list query JOIN sẵn và trả `categoryName` → `NewsCard` render `article.categoryName`, không import
gì, không async, không thêm round-trip. Áp dụng y hệt cho `PRODUCT_CATEGORIES.find(...)` ở product detail.

### 2 lớp cache
```ts
// Lớp ngoài: dedupe trong 1 render — generateMetadata + page + opengraph-image cùng cần 1 row.
// fetch-memoization không áp dụng cho Drizzle (docs Next nói rõ: dùng React cache() khi không có fetch).
export const getProductBySlug = cache(async (slug: string) => getProductBySlugCached(slug));

// Lớp trong: cache xuyên request, invalidate bằng tag từ admin.
const getProductBySlugCached = unstable_cache(
  async (slug: string) => { /* db.select... */ },
  ["product-by-slug"],
  { tags: [CACHE_TAGS.products], revalidate: 3600 },
);
```

`getRelatedNews(article, limit)` **giữ signature cũ** (call site đang truyền cả object article) nhưng
delegate sang inner function nhận primitive — `unstable_cache` key theo argument đã serialize, truyền cả
object article sẽ tạo 1 cache entry riêng cho từng nội dung bài viết (rác).

## Rendering & invalidation từng route

| Route | Rendering | Admin sửa thì tới bằng cách nào |
|---|---|---|
| `/`, `/ve-chung-toi`, `/lien-he`, `/nhuong-quyen`, `/hoi-dap` | prerender lúc build | `revalidatePath("/")`… |
| `/san-pham/[slug]`, `/tin-tuc/[slug]` | prerender qua `generateStaticParams`; slug lạ render on-demand rồi cache (`dynamicParams` default `true`) | `revalidatePath("/tin-tuc/[slug]", "page")` — invalidate **mọi** instance |
| `/san-pham`, `/san-pham/danh-muc/[slug]`, `/tin-tuc`, `/he-thong-cua-hang` | **dynamic** (đọc `searchParams`) → render mỗi request, nhưng phần DB lấy từ `unstable_cache` | `revalidateTag(...)` |

4 route dynamic là lý do lớp `unstable_cache` làm việc thật, không phải tối ưu hoá non.

## `lib/cache-tags.ts` + `lib/cache.ts`

```ts
export const CACHE_TAGS = {
  products: "products", productCategories: "product-categories",
  news: "news",         newsCategories: "news-categories",
  stores: "stores",     faqs: "faqs",
  promotions: "promotions",
} as const;
```

```ts
// lib/cache.ts — gọi từ Server Action của admin
/**
 * revalidateTag  → invalidate entry của unstable_cache
 * revalidatePath → invalidate HTML ĐÃ PRERENDER của route static
 * Phải làm CẢ HAI: tag một mình không rebuild được route prerender lúc build.
 */
export function revalidateNews() {
  revalidateTag(CACHE_TAGS.news);
  revalidatePath("/");
  revalidatePath("/tin-tuc");
  revalidatePath("/tin-tuc/[slug]", "page");
}
export function revalidateProducts()          { /* tag + "/", "/san-pham", 2 route [slug] */ }
export function revalidateStores()            { /* tag + "/he-thong-cua-hang", "/" */ }
export function revalidateFaqs()              { /* tag + "/hoi-dap", "/nhuong-quyen" */ }
export function revalidateProductCategories() { /* tag products + productCategories + revalidatePath("/", "layout") */ }
export function revalidateNewsCategories()    { /* tag news + newsCategories + revalidatePath("/", "layout") */ }

/**
 * Khuyến mãi hiện ở NHIỀU nơi: strip trang chủ, badge trên card + detail sản phẩm,
 * và trang /khuyen-mai. Sửa 1 khuyến mãi phải làm mới hết -> KHÔNG được chỉ revalidate /khuyen-mai.
 */
export function revalidatePromotions() {
  revalidateTag(CACHE_TAGS.promotions);
  revalidatePath("/");
  revalidatePath("/khuyen-mai");
  revalidatePath("/khuyen-mai/[slug]", "page");
  revalidatePath("/san-pham");                        // badge trên card
  revalidatePath("/san-pham/[slug]", "page");         // badge trên detail
  revalidatePath("/san-pham/danh-muc/[slug]", "page");
}
```

**Category đổi phải `revalidatePath("/", "layout")`** — `Header` và `Footer` render danh sách danh mục
trên **mọi** trang, chúng sống trong `app/(public)/layout.tsx`.

**Sửa variant giá phải gọi `revalidateProducts()`** — variant không có hàm revalidate riêng vì nó không
bao giờ hiển thị độc lập, luôn đi cùng product.

## Seed

- Copy nội dung `data/*.ts` hiện tại sang `scripts/seed-data/{products,news,stores,faqs,promotions}.ts`
  (thêm bộ FAQ + bộ khuyến mãi khởi đầu vì hiện chưa có).
- **`scripts/seed-data/products.ts` phải đổi cấu trúc**: mỗi sản phẩm giờ có `variants: [{sizeLabel, price}]`
  thay vì `price: number`. Lấy giá thật từ ảnh menu (L/XL), món không có size thì `sizeLabel: ""`.
- `scripts/seed.ts`: insert theo thứ tự category → product → variant → item khác; dùng
  `ON CONFLICT (slug) DO UPDATE` để chạy lại được; với variant thì `DELETE` variant cũ của product rồi
  insert lại (đơn giản và đúng vì variant không có ý nghĩa độc lập); join `content: string[]` thành
  markdown bằng `"\n\n"`; **skip `san-pham-noi-bat`**.
- `scripts/seed-admin.ts`: idempotent (đã có thì update password) → kiêm luôn escape hatch reset mật khẩu.
- Chạy: `npm run db:seed` rồi `npm run db:seed:admin`. Verify bằng `npm run db:studio`.

## Type bổ sung

```ts
// types/news.ts
export type NewsListItem = NewsArticle & { categoryName: string };
export type NewsDetail   = NewsListItem & { contentMarkdown: string };

// types/product.ts — xem mục 2.1 (Product KHÔNG còn field `price`)
export type ProductVariant = { sizeLabel: string; price: number };
export type ProductWithCategory = Product & { categoryName: string };

// types/promotion.ts (mới)
export type Promotion = {
  slug: string; title: string; badgeText: string | null;
  description: string | null; imageUrl: string | null; linkUrl: string | null;
  startsAt: string | null; endsAt: string | null;
};

// types/faq.ts (mới)
export type Faq      = { id: number; question: string; answer: string };
export type FaqGroup = { slug: string; name: string; items: Faq[] };
```

`types/store.ts`: `Store.id` đổi `string` → `number` (chỉ dùng ở `key={store.id}` — **grep lại trước khi
commit**), thêm `slug: string`.

## Giữ static, KHÔNG đưa vào DB

`data/franchise.ts` (`FRANCHISE_MODELS/STEPS/ADVANTAGES`) và `data/about.ts` (`BRAND_TIMELINE`,
`CORE_VALUES`, `TEAM_MEMBERS`, `PRESS_MENTIONS`) — đây là brand copy, không phải nội dung editorial.
Quyết định có chủ đích, đã chốt với người dùng. Nếu sau này cần sửa được từ admin thì `franchise_models`
là bảng hiển nhiên tiếp theo.
