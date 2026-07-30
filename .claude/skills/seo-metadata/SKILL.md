---
name: seo-metadata
description: Use when adding or changing SEO on Demo Tea — page metadata, generateMetadata, canonical URLs, JSON-LD structured data, sitemap, robots, OG images, manifest, or when creating any new public page (a new page always needs metadata + sitemap entry). Triggers on "SEO", "metadata", "title/description", "canonical", "JSON-LD", "structured data", "schema.org", "sitemap", "robots", "OG image", "open graph", "thêm trang mới", or any edit to lib/seo*, app/sitemap.ts, app/robots.ts, app/*opengraph-image*, components/seo/.
---

# SEO & metadata — Demo Tea

Đọc `.claude/plans/demo-tea-admin/06-seo.md` trước khi bắt đầu.
**Kiểm API trong `node_modules/next/dist/docs/01-app/03-api-reference/` — Next 16 đổi nhiều thứ.**

## Thêm 1 trang public mới — 4 việc bắt buộc

Trang mới **không được** merge nếu thiếu bất kỳ việc nào:

1. **Metadata** qua `buildMetadata()`:
   ```ts
   export const metadata = buildMetadata({
     title: "Tiêu đề",            // KHÔNG kèm tên brand — template ở root tự thêm
     description: `... ${BRAND.name} ...`,   // BẮT BUỘC, sinh từ BRAND/số liệu thật
     path: "/duong-dan",          // → canonical + og:url
   });
   ```
2. **Thêm vào `app/sitemap.ts`** với `changeFrequency` + `priority` hợp lý.
3. **Breadcrumb** — dùng `PageHero` hoặc `Breadcrumb` (BreadcrumbList JSON-LD tự sinh bên trong).
4. **Heading**: đúng **1 `<h1>`**/trang, `SectionHeader` → `<h2>`, card → `<h3>`.

Route dynamic thì dùng `generateMetadata` + `generateStaticParams`, và nhánh không tìm thấy phải trả
`robots: { index: false, follow: false }`.

## Quy tắc metadata

| Việc | Quy tắc |
|---|---|
| Tiêu đề | `title` là string **không** kèm brand; root `title.template` = `%s — ${BRAND.name}`. Trang chủ dùng `title: { absolute: ... }` để tránh "Demo Tea — Demo Tea" |
| `openGraph.title` | **Phải tự thêm hậu tố brand** — `title.template` KHÔNG áp dụng cho `openGraph.title` |
| Description | **Bắt buộc có** ở mọi trang. Sinh từ `BRAND` + số liệu thật (số sản phẩm/cửa hàng/tỉnh), không hard-code tên brand |
| Canonical | `buildMetadata` tự set từ `path`. **Không** đưa `searchParams` vào canonical — trang filter phải canonical về path trần |
| `metadataBase` | Chỉ ở root layout. Thiếu nó + dùng URL tương đối = **build error** |
| OG image | Thường **bỏ trống** `image` — file-based `opengraph-image` thắng config object và tự thừa hưởng |
| `themeColor` | Thuộc `export const viewport`, **không** thuộc `metadata` (Next 14+) |
| Trang admin/404 | `robots: { index: false, follow: false }` |

`generateMetadata` và page dùng **cùng** query đã bọc React `cache()` → 1 DB hit, không 2.
**Không gọi `notFound()` trong `generateMetadata`** — page đã tự làm, throw 2 chỗ chỉ nhân đôi việc.

## JSON-LD

Dùng `components/seo/JsonLd.tsx` + builder trong `lib/seo/schema.ts`. Type từ `schema-dts`
(devDependency types-only) — **không tự viết interface, không `any`**.

| Schema | Ở đâu | Lưu ý |
|---|---|---|
| Organization + WebSite | root layout, 1 lần | **Filter bỏ social `"#"`** khỏi `sameAs` (hiện `BRAND.social` toàn `"#"` → markup invalid). Rỗng thì bỏ hẳn field. **Không** khai `SearchAction` (site không có trang tìm kiếm) |
| BreadcrumbList | tự sinh trong `Breadcrumb.tsx` | Item cuối không có `href` → bỏ `item`. Đừng cố dựng URL hiện tại (server component không có pathname) |
| Product | product detail | `priceCurrency: "VND"`. **Bỏ `image`** thay vì trỏ placeholder. **Không bịa `aggregateRating`/`review`** |
| NewsArticle | news detail | `headline` ≤110 ký tự (truncate phòng xa), `inLanguage: "vi-VN"` |
| FAQPage | **CHỈ `/hoi-dap`** | Block FAQ trên `/nhuong-quyen` render Accordion **nhưng KHÔNG** JSON-LD — 2 URL cùng khai FAQPage cho cùng Q&A là tín hiệu duplicate |
| CafeOrCoffeeShop | `/he-thong-cua-hang` | **1 `ItemList` chứa các node**, không phải 60 thẻ `<script>`. `geo`/`openingHoursSpecification`/`hasMap` emit **có điều kiện** khi cột nullable có dữ liệu |
| ItemList cho grid sản phẩm/tin tức | **KHÔNG làm** | Google không render rich result cho vertical này; chỉ thêm schema phải đồng bộ với pagination/filter |

Quy tắc chung: **không bao giờ khai structured data cho dữ liệu không có thật.** Thiếu field thì bỏ
field, không bịa giá trị placeholder.

## Sitemap & robots

- **Không** đưa URL query-string vào sitemap (`?danh-muc=`, `?tinh-thanh=`, `?page=`) — chúng là view đã
  lọc của trang đã có, gây duplicate-content dilution và đốt crawl budget.
- Bỏ `san-pham-noi-bat` khỏi danh sách category (khớp với `generateStaticParams`).
- `lastModified` từ `updated_at`/`published_at`.
- `robots.ts`: `!IS_INDEXABLE` → `disallow: "/"` (chặn deploy preview). Ngược lại disallow
  `/admin`, `/api/`, `/__forms.html`.
- `MetadataRoute.Robots` **không có khái niệm `noindex`** — chỉ allow/disallow. Muốn noindex thì dùng
  `metadata.robots` hoặc header `X-Robots-Tag`.
- `/admin` cần **cả 3 lớp**: robots.txt + `metadata.robots` ở admin layout + `X-Robots-Tag` trong
  `proxy.ts` (robots.txt là crawl directive, không phải index directive).

## OG image (next/og)

- Giữ `app/opengraph-image.tsx` **hoàn toàn static** (không dùng request-time API) → được prerender
  thành file thật lúc build. Quan trọng vì có báo cáo OG route trên Netlify trả `text/html` cho scraper UA.
- **`ImageResponse` không dùng được `next/font`**, và font mặc định của next/og **không có dấu tiếng
  Việt** → phải `readFile` 1 file `.ttf` có tiếng Việt từ `assets/`. Hiện chưa lộ vì `BRAND.name` là
  ASCII, **vỡ ngay khi rebrand sang tên tiếng Việt**.
- Đây là **chỗ duy nhất được hard-code hex màu brand** (next/og không đọc CSS variable) — phải có
  comment nói rõ "mirror app/globals.css :root, cập nhật khi rebrand".

## Verify

**Local**: view source kiểm `<meta name="description">`, JSON-LD; `/sitemap.xml`; `/robots.txt`;
slug sai → 404 brand-styled có `noindex`.

**Sau deploy**: Rich Results Test (1 product / 1 article / 1 breadcrumb) · Facebook Sharing Debugger +
LinkedIn Post Inspector (`/` và 1 bài viết) · `curl -I` route OG kiểm `Content-Type: image/png` ·
`curl -I /admin` kiểm `X-Robots-Tag` · `robots.txt` trên preview phải là `Disallow: /` ·
submit sitemap lên Search Console.
