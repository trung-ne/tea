# 06 — Phase 6: SEO

Tất cả API đã đối chiếu với docs Next 16.2.12 cài trong `node_modules/next/dist/docs/01-app/` —
không suy đoán từ kiến thức cũ.

## Hiện trạng (để biết đang sửa gì)

- `app/layout.tsx`: `metadata` chỉ có `title`, `description`, `openGraph: { title, siteName }`.
  **Không** `metadataBase`, không canonical, không twitter, không robots, không OG image.
- 6 page tĩnh: chỉ `title` dạng `` `${X} — ${BRAND.name}` ``, **không có description**.
- 3 route dynamic: `generateMetadata` chỉ trả `title`.
- **Không có**: `sitemap.ts`, `robots.ts`, JSON-LD, `opengraph-image`, `manifest.ts`, `not-found.tsx`,
  `error.tsx`, `icon`/`apple-icon`. Chỉ có `app/favicon.ico`.
- `Breadcrumb.tsx` render breadcrumb bằng `<span>` lồng nhau, **không** có BreadcrumbList structured data.

## 1. Canonical URL

`config/brand.ts` thêm:
```ts
/** Canonical production origin. Không có trailing slash. Dùng cho metadataBase, canonical, sitemap, JSON-LD @id. */
url: "https://demotea.vn",
```
Giữ nguyên `website: "www.demotea.vn"` (dạng người đọc, hiện trên `/lien-he`).

Thứ tự resolve: `process.env.NEXT_PUBLIC_SITE_URL` → `BRAND.url`. Production **để trống** env → canonical
luôn = `BRAND.url` (rebrand = sửa 1 file). Deploy preview *có thể* set để OG/metadataBase tự resolve trên
host preview — mà preview vốn `noindex` nên canonical preview không rò rỉ được.

**Không** dùng `URL`/`DEPLOY_PRIME_URL` của Netlify trực tiếp: chúng là biến server build-time, còn
`metadataBase`/canonical cần được inline vào metadata client-visible một cách xác định.

## 2. `lib/seo.ts`

```ts
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? BRAND.url).replace(/\/+$/, "");
export const OG_LOCALE = "vi_VN";
/** Chỉ production mới indexable — xem netlify.toml contexts. */
export const IS_INDEXABLE = process.env.SEO_INDEXABLE !== "false";

export function absoluteUrl(path = "/"): string { ... }

/** Builder duy nhất — mỗi page chỉ còn ~3 dòng metadata. */
export function buildMetadata({
  title,        // KHÔNG kèm hậu tố brand — template ở root tự thêm
  description,
  path,         // "/san-pham/tra-sua-nuong" → canonical + og:url
  image,        // optional; bỏ trống để thừa hưởng opengraph-image của segment
  type = "website",
  publishedTime,
  index = true,
}: BuildMetadataInput): Metadata
```

2 điều dễ sai:
- **`openGraph.title` phải tự thêm hậu tố brand** — `title.template` **không** áp dụng cho
  `openGraph.title`.
- **Bỏ trống `image` là trường hợp bình thường**: file-based `opengraph-image` thắng config object theo
  docs Next → OG image ở root được thừa hưởng tự động.

## 3. Root layout metadata

```ts
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${BRAND.name} — ${BRAND.tagline}`, template: `%s — ${BRAND.name}` },
  description: `${BRAND.name} — thương hiệu trà sữa nhượng quyền với hơn ${BRAND.stats.storesCount} cửa hàng tại ${BRAND.stats.provincesCount} tỉnh thành...`,
  applicationName: BRAND.name,
  alternates: { canonical: "/" },
  openGraph: { type: "website", locale: OG_LOCALE, url: "/", siteName: BRAND.name, title: ... },
  twitter: { card: "summary_large_image", title: ... },
  robots: IS_INDEXABLE
    ? { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } }
    : { index: false, follow: false },
  icons: { icon: "/favicon.ico" },
  manifest: "/manifest.webmanifest",
  formatDetection: { telephone: true },   // hotline là số điện thoại — GIỮ detection bật
  // verification: { google: "" },        // dán token Search Console khi có
};

// themeColor thuộc viewport, KHÔNG thuộc metadata (từ Next 14+)
export const viewport: Viewport = { themeColor: "#1B9C4B" };
```

Cố ý **không** set: `alternates.languages` (site vi-only, xem §9), `openGraph.images` (file convention lo).

## 4. Metadata từng page — chuỗi tiếng Việt cụ thể

Tất cả sinh từ `BRAND` và số liệu thật, **không hard-code tên brand**.

| Route | title | description |
|---|---|---|
| `/` | `{ absolute: \`${BRAND.name} — ${BRAND.tagline}\` }` — dùng `absolute` để tránh "Demo Tea — Demo Tea" | Thương hiệu trà sữa nhượng quyền với hơn N cửa hàng tại M tỉnh thành. Menu K+ thức uống, hệ thống cửa hàng toàn quốc và hai mô hình đầu tư nhượng quyền. |
| `/ve-chung-toi` | `"Về chúng tôi"` | Câu chuyện thương hiệu, tầm nhìn và giá trị cốt lõi — từ {foundedYear} đến hệ thống hơn N cửa hàng trên toàn quốc. |
| `/san-pham` | `"Sản phẩm"` | Toàn bộ menu: trà sữa đậm vị, trà sữa healthy, trà kem cheese, trà trái cây, cà phê, trà nguyên chất và topping. Xem giá và yêu cầu tư vấn. |
| `/tin-tuc` | `"Tin tức"` | Tin tức sản phẩm mới, ưu đãi - khuyến mãi, tin nhượng quyền và tin thương hiệu mới nhất. |
| `/he-thong-cua-hang` | `"Hệ thống cửa hàng"` | Tìm cửa hàng gần bạn — N cửa hàng tại M tỉnh thành. Lọc theo tỉnh/thành để xem địa chỉ và số điện thoại. |
| `/nhuong-quyen` | `"Nhượng quyền"` | Hai mô hình đầu tư linh hoạt, quy trình hợp tác {FRANCHISE_STEPS.length} bước và hỗ trợ vận hành toàn diện. Đăng ký nhận tư vấn hôm nay. |
| `/lien-he` | `"Liên hệ"` | Hotline {hotline}, email {email}. Giờ làm việc: {workingHours}. |
| `/hoi-dap` | `"Hỏi đáp"` | Giải đáp các câu hỏi thường gặp về sản phẩm, hệ thống cửa hàng, chi phí và điều kiện nhượng quyền. |
| `/khuyen-mai` *(mới)* | `"Khuyến mãi"` | Cập nhật các chương trình ưu đãi, khuyến mãi đang áp dụng tại hệ thống cửa hàng. |

Kết quả mỗi page chỉ còn:
```ts
export const metadata = buildMetadata({
  title: "Nhượng quyền",
  description: `Hai mô hình đầu tư linh hoạt, quy trình hợp tác ${FRANCHISE_STEPS.length} bước...`,
  path: "/nhuong-quyen",
});
```

## 5. `generateMetadata` cho 3 route dynamic

```ts
// /san-pham/[slug]
const product = await getProductBySlug(slug);
if (!product) return { title: "Không tìm thấy sản phẩm", robots: { index: false, follow: false } };
// product.price KHÔNG còn tồn tại (đổi sang product_variants, xem 01-db-schema.md mục 2.1) —
// dùng priceFrom/priceTo đã aggregate sẵn ở query layer.
const priceText = product.priceFrom == null
  ? ""
  : product.priceFrom === product.priceTo
    ? ` Giá ${product.priceFrom.toLocaleString("vi-VN")}đ`
    : ` Giá từ ${product.priceFrom.toLocaleString("vi-VN")}đ`;
return buildMetadata({
  title: product.name,
  description: `${product.shortDescription}${priceText} tại ${BRAND.name}.`,
  path: `/san-pham/${product.slug}`,
});

// /tin-tuc/[slug]
return buildMetadata({
  title: article.title, description: article.excerpt, path: `/tin-tuc/${article.slug}`,
  type: "article", publishedTime: new Date(article.publishedAt).toISOString(),
});

// /san-pham/danh-muc/[slug] — mô tả có số món + giá từ
```

**2 quy tắc:**
1. Nhánh không tìm thấy **phải** trả `robots: { index: false }`. Hiện tại đang trả `{ title: BRAND.name }`
   → trang 404 có title trông hợp lệ.
2. **KHÔNG gọi `notFound()` trong `generateMetadata`.** Next render metadata và page đồng thời; page đã
   tự `notFound()` rồi, throw ở cả 2 chỗ chỉ nhân đôi việc.

**Caching**: `generateMetadata` + page + `opengraph-image` cùng cần 1 row. `fetch` memoization không áp
dụng cho Drizzle → dùng React `cache()` (đúng như ghi chú trong docs Next local: "React `cache` can be
used if `fetch` is unavailable"). Xem lớp cache 2 tầng ở `01-db-schema.md`.

## 6. JSON-LD

`npm i -D schema-dts` — types-only devDependency, 0 byte runtime, là package của Google, cho type-safety
trên từng property name. Thoả rule "không `any`" tốt hơn nhiều so với tự viết ~200 dòng interface.

```tsx
// components/seo/JsonLd.tsx — server component
export function JsonLd<T extends Thing>({ data }: { data: WithContext<T> }) {
  return (
    <script
      type="application/ld+json"
      // Dữ liệu từ DB/config của mình, nhưng escape "<" là defence in depth:
      // 1 string field không bao giờ được phá được ra khỏi thẻ <script>.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
```

`lib/seo/schema.ts` — builders với `@id` nhất quán (`ORG_ID = ${SITE_URL}/#organization`,
`WEBSITE_ID = ${SITE_URL}/#website`) để các entity cross-reference nhau.

| Schema | Ở đâu | Chi tiết / quyết định |
|---|---|---|
| **Organization** | root layout (1 lần, site-wide) | `@id: ORG_ID`, name, url, `logo` → tạm dùng `absoluteUrl("/opengraph-image")` (chưa có file logo thật), description, `foundingDate`, email, `telephone`, `address` (PostalAddress + `addressCountry: "VN"`), `contactPoint`. **`sameAs`: filter bỏ `"#"`** — hiện toàn bộ `BRAND.social` là `"#"`, emit `sameAs: ["#","#"]` là markup invalid trong Search Console. Rỗng thì **bỏ hẳn** field |
| **WebSite** | root layout | `@id: WEBSITE_ID`, url, name, `inLanguage: "vi-VN"`, `publisher: { "@id": ORG_ID }`. **Bỏ `potentialAction`/SearchAction** — site không có trang tìm kiếm; khai sitelinks searchbox trỏ vào URL 404 tệ hơn là không khai |
| **BreadcrumbList** | **sinh trong `Breadcrumb.tsx`** | Xem §6.1 |
| **Product** | product detail | name, description, `category: categoryName`, `brand`, url. **Sản phẩm có nhiều mức giá (L/XL)** → dùng `offers: { "@type": "AggregateOffer", lowPrice, highPrice, offerCount: variants.length, priceCurrency: "VND", availability: InStock }` khi `variantCount > 1`; dùng `Offer` đơn (`price` string) khi `variantCount === 1`. **Bỏ `image`** thay vì trỏ placeholder. **KHÔNG bịa `aggregateRating`/`review`.** Lưu ý: Google không cho product rich result nếu không có image/review → đây là future-proofing, không phải thắng ngay |
| **ItemList + Offer** *(khuyến mãi)* | `/khuyen-mai` | **KHÔNG dùng `FAQPage`/`SpecialAnnouncement` bịa đặt.** Mỗi khuyến mãi là 1 `Offer` với `name`, `description`, `validFrom: startsAt`, `validThrough: endsAt` (bỏ field nếu null), `seller: {"@id": ORG_ID}`. Trang danh sách bọc trong `ItemList` |
| **NewsArticle** | news detail | `headline` (**≤110 ký tự, truncate phòng xa**), description, `datePublished` + `dateModified` (dùng `updated_at`), `author`/`publisher` = `{"@id": ORG_ID}`, `mainEntityOfPage`, `articleSection: categoryName`, `inLanguage: "vi-VN"`, `articleBody: content.join("\n\n")`. Chọn `NewsArticle` (không `BlogPosting`) vì 4 danh mục đều là announcement — cả 2 đều được Google chấp nhận, **không cần đắn đo** |
| **FAQPage** | **CHỈ `/hoi-dap`** | Block FAQ trên `/nhuong-quyen` render Accordion **nhưng KHÔNG có JSON-LD**: 2 URL cùng khai FAQPage cho cùng bộ Q&A là tín hiệu duplicate structured data, Google chọn 1 cách tuỳ ý → không được gì mà thêm rủi ro. (Cũng nên biết: từ 2023 Google chỉ hiện FAQ rich result cho site y tế/chính phủ lớn → lợi ích SEO nhỏ; giá trị thật là nội dung on-page) |
| **CafeOrCoffeeShop** | `/he-thong-cua-hang` | **1 `ItemList` chứa các node** (không phải 60 thẻ `<script>` rời — giữ HTML nhỏ). Xem §6.2 |
| **ItemList** cho grid sản phẩm/tin tức | **KHÔNG làm** | Google chỉ render ItemList rich result cho vertical host-carousel-eligible (recipe, course, restaurant…) — site này không thuộc. Với product grid: không đổi gì trên SERP mà thêm 1 schema phải đồng bộ với pagination + filter |

### 6.1 BreadcrumbList sinh trong `Breadcrumb.tsx` — nên làm

Lợi: `Breadcrumb.tsx` đã là server component (render được `<script>`); mọi trang có breadcrumb được ăn
theo với 0 công sức mỗi page; markup **không bao giờ lệch** với breadcrumb hiển thị (Google yêu cầu phải
khớp); `PageHero` thừa hưởng miễn phí vì nó chỉ forward `items`.

Đã verify **không có trang nào render 2 breadcrumb**: 6 trang dùng `PageHero` (render đúng 1 `Breadcrumb`),
2 trang detail dùng `Breadcrumb` trần. Vẫn thêm prop opt-out cho tương lai:

```tsx
export function Breadcrumb({ items, className, jsonLd = true }: {
  items: BreadcrumbItem[]; className?: string; jsonLd?: boolean;
}) {
  return (
    <>
      {jsonLd && items.length > 1 ? <JsonLd data={breadcrumbSchema(items)} /> : null}
      <nav /* … */ />
    </>
  );
}
```

2 lưu ý:
- **Item cuối không có `href`.** Google cho phép `ListItem` cuối bỏ `item` → build `position` từ index,
  set `item: absoluteUrl(href)` **chỉ khi** có `href`. **Đừng cố tự dựng URL hiện tại** — `Breadcrumb` là
  server component không có pathname, đoán sẽ ra canonical sai.
- Sửa luôn semantic: `<nav aria-label="breadcrumb">` phải bọc `<ol>/<li>` thay vì `<span>` lồng nhau, và
  dấu `/` phân cách phải `aria-hidden`.

### 6.2 Store schema khi chưa có lat/lng

Với `{ id, name, province, address, phone }` hiện tại, cái hợp lệ và hữu ích **ngay bây giờ**:
```ts
{ "@type": "CafeOrCoffeeShop", "@id": `${SITE_URL}/he-thong-cua-hang#${store.slug}`,
  name, telephone,
  address: { "@type": "PostalAddress", streetAddress: address, addressRegion: province, addressCountry: "VN" },
  parentOrganization: { "@id": ORG_ID }, brand: { "@id": ORG_ID },
  url: absoluteUrl("/he-thong-cua-hang"), servesCuisine: "Trà sữa" }
```
Đủ để Google hiểu entity, **nhưng chưa đủ cho local rich result / map pin** — cần `geo` (hoặc `hasMap`
resolve được) + `openingHoursSpecification` + `image`. Schema ở `01` **đã có sẵn** các cột nullable
`latitude`/`longitude`/`opening_hours`/`map_url`/`image_url` → emit `geo`/`openingHoursSpecification`/
`hasMap` **có điều kiện** khi cột có dữ liệu.

Follow-up (không làm bây giờ): trang riêng từng cửa hàng `/he-thong-cua-hang/[slug]` — đó mới là nơi
LocalBusiness markup thực sự có giá trị.

## 7. `app/sitemap.ts` + `app/robots.ts`

Sitemap gồm: 8 route tĩnh + `/hoi-dap` + `/khuyen-mai` + product categories (**bỏ `san-pham-noi-bat`**,
khớp với `generateStaticParams`) + products + news + **promotion slug** (chỉ khuyến mãi `active`, dùng
`getAllPromotionSlugs()` — khuyến mãi đã hết hạn **không** vào sitemap). `lastModified` từ
`updated_at`/`published_at`. `changeFrequency`/`priority`: home 1.0 weekly, `/san-pham` & `/nhuong-quyen`
0.9, `/he-thong-cua-hang` & `/tin-tuc` & `/khuyen-mai` 0.8, `/ve-chung-toi` 0.7 monthly, `/hoi-dap` 0.6,
`/lien-he` 0.5 yearly; product featured 0.8 vs thường 0.6.

`sitemap.ts` "is a special Route Handler that is cached by default unless it uses a Request-time API"
(docs) → không dùng request-time API, và nó dùng cùng `lib/queries/*` nên `revalidateTag` từ admin cũng
làm mới sitemap.

**Loại URL query-string ra khỏi sitemap**: `/tin-tuc?danh-muc=x`, `/he-thong-cua-hang?tinh-thanh=x`,
`?page=N`. Lý do: chúng là *view đã lọc* của trang đã có trong sitemap, không phải nội dung riêng; đưa vào
là mời duplicate-content dilution và đốt crawl budget cho 4 + 60 trang gần giống nhau. `buildMetadata`
không đọc `searchParams` nên canonical của chúng tự trỏ về path trần → crawler tự consolidate.
`rel=prev/next` đã deprecated, Google tự tìm item qua link trong trang.

```ts
// app/robots.ts
if (!IS_INDEXABLE) return { rules: { userAgent: "*", disallow: "/" } };   // chặn deploy preview
return {
  rules: {
    userAgent: "*",
    allow: "/",
    // KHÔNG disallow /api/ toàn bộ: /api/media/... phải crawl được để ảnh sản phẩm
    // lên Google Images. Chỉ chặn 2 endpoint ghi dữ liệu.
    disallow: ["/admin", "/api/leads", "/api/admin", "/__forms.html"],
  },
  sitemap: absoluteUrl("/sitemap.xml"),
  host: absoluteUrl("/"),
};
```
⚠️ **Sai lầm dễ mắc**: `disallow: ["/api/"]` (chặn cả `/api/media/...`) sẽ ngăn Googlebot-Image crawl
ảnh sản phẩm/tin tức phục vụ qua `/api/media/[...key]` → ảnh không lên Google Images. `/api/media` phải
**cho phép** crawl (nó chỉ GET, không có gì bí mật) — chỉ chặn 2 endpoint ghi (`/api/leads`,
`/api/admin`).
> `MetadataRoute.Robots` **không có khái niệm `noindex`** — chỉ `allow`/`disallow` (đã kiểm docs).

**3 lớp cho `/admin`** (robots.txt là crawl directive, **không** phải index directive — URL admin được
link tới vẫn có thể bị index):
1. `robots.ts` disallow
2. `app/admin/(protected)/layout.tsx` export `metadata.robots = { index: false, follow: false, nocache: true }`
   — segment metadata được kế thừa nên 1 khai báo phủ toàn bộ CRUD
3. Header `X-Robots-Tag` trong `proxy.ts` (đã có ở `03-auth.md`) — lớp duy nhất phủ được response không
   phải HTML và cả redirect

`/__forms.html` disallow để trang stub rỗng không vào index (nó cũng đã có `<meta name="robots" content="noindex">`).

## 8. OG image

`app/opengraph-image.tsx` — `ImageResponse` từ `next/og`, thẻ brand: mark `DT` trong hình tròn
`#1B9C4B` trên nền `#F3FBF5`, gradient `#FFC93C` góc trên phải, thanh `#1B9C4B` dưới cùng.
`export const size = { width: 1200, height: 630 }`, `alt`, `contentType`.

**Giữ hoàn toàn static (không dùng request-time API)** để được prerender thành file thật lúc build —
quan trọng vì có 1 báo cáo forum về OG route trên Netlify trả `Content-Type: text/html` cho scraper UA.
Commit thêm `public/og-default.png` làm fallback nếu verify sau deploy thấy hỏng.

`app/tin-tuc/[slug]/opengraph-image.tsx` — cùng shell, thay tagline bằng headline bài viết (clamp ~90 ký
tự) + eyebrow danh mục + ngày. Dùng `getNewsBySlug` (đã bọc `cache()`) nên dedupe với page +
`generateMetadata`.

**Font là blocker ẩn**: `ImageResponse` **không dùng được `next/font`** (Geist inject bằng CSS, không có
bytes lúc render), và font mặc định của next/og là subset Latin **không có dấu tiếng Việt** → sẽ ra tofu.
→ Commit `assets/BeVietnamPro-ExtraBold.ttf` (SIL OFL, thiết kế cho tiếng Việt) và
`readFile(join(process.cwd(), "assets/…ttf"))` — đúng như ví dụ trong docs Next local, chạy lúc build,
không cần network. Hiện `BRAND.name`/`tagline` là ASCII nên chưa lộ, **nhưng vỡ ngay khi rebrand sang tên
tiếng Việt** → làm luôn, đừng để nợ.

Nice-to-have, để sau: `app/san-pham/[slug]/opengraph-image.tsx` (tên + giá).

## 9. manifest, 404, ngôn ngữ

- `app/manifest.ts` — `name`, `short_name`, `start_url: "/"`, `display: "standalone"`, `lang: "vi"`,
  `background_color: "#F3FBF5"`, `theme_color: "#1B9C4B"`. File được serve tại **`/manifest.webmanifest`**
  → đúng giá trị mà `metadata.manifest` phải trỏ tới. Icon PNG 192/512 + `app/icon.png` +
  `app/apple-icon.png`: **blocked, chờ logo thật từ người dùng.**
- `app/not-found.tsx` — hiện **chưa có** → slug sai render 404 mặc định đen-trắng, không header/footer,
  không metadata. Thêm: brand-styled, `<h1>Không tìm thấy trang</h1>`, copy tiếng Việt ngắn, 4 link cứu
  (`/`, `/san-pham`, `/tin-tuc`, `/lien-he`) + hotline từ `BRAND`, `robots: { index: false }`. Nó render
  trong `(public)/layout.tsx` nên Header/Footer/floating buttons có sẵn. Thêm luôn `app/error.tsx` +
  `app/global-error.tsx`.
- Site vi-only → giữ `<html lang="vi">`. **KHÔNG** emit `alternates.languages`/`hreflang`: bộ hreflang chỉ
  self-reference không thêm gì, mà sai thì có hại. Có emit `openGraph.locale: "vi_VN"` và
  `inLanguage: "vi-VN"` trong JSON-LD.

## 10. Hai lỗi audit sửa cùng pass này

**Header dropdown a11y (bug thật)** — `components/layout/Header.tsx` dòng ~41 và ~55:
`<span className="cursor-default hover:text-brand-primary">Sản phẩm ▾</span>` trong `.group` mà submenu chỉ
mở bằng `group-hover`. Hệ quả: keyboard user **không bao giờ** tới được submenu (`<span>` không focusable,
không có variant `focus-within`), screen reader không có semantic menu, touch phụ thuộc hover emulation.
Sửa: `<button type="button" aria-expanded aria-controls>` + thêm `group-focus-within:visible
group-focus-within:opacity-100` cạnh variant hover + bọc submenu trong `<ul role="menu">/<li>` + `Escape`
để đóng. Hoặc tốt hơn: `npx shadcn add navigation-menu` (chưa cài) — nó xử lý sẵn tất cả.
Crawlability **không** bị ảnh hưởng (link submenu đã ở trong DOM, chỉ ẩn về mặt hình ảnh) → đây thuần
a11y/UX.

**Heading audit** — các vấn đề đã xác nhận khi đọc code:
- `app/(public)/he-thong-cua-hang/page.tsx` (~dòng 32) dùng `<h2>Tham gia hợp tác cùng {BRAND.name}</h2>`
  cho banner CTA nằm **trên** các section nội dung thật → CTA không phải content heading, **hạ xuống
  `<p className="text-xl font-extrabold">`**.
- `app/(public)/page.tsx` không có `<h1>` trong file page — nó nằm trong `HeroSection`. **Verify
  `HeroSection` dùng đúng 1 `<h1>`**, và `Marquee` (lặp `"${BRAND.name} — ${BRAND.tagline}"`) **không phải
  heading** và phải `aria-hidden` (text trang trí lặp lại làm nhiễu cả accessibility tree và nội dung được
  extract).
- `PageHero` render `<h1>` qua `CharReveal` (split từng ký tự) → **verify ký tự là inline `<span>` BÊN
  TRONG một `<h1>` duy nhất**, và text đầy đủ vẫn có cho crawler khi `prefers-reduced-motion` hoặc JS tắt.
  CLAUDE.md đã yêu cầu điều này; đáng kiểm tra riêng vì `<h1>` là text quan trọng nhất mọi trang con.
- Verify `SectionHeader` emit `<h2>` và card (`ProductCard`/`NewsCard`/`StoreCard`/`TeamCard`) emit `<h3>`
  — 1 grid toàn `<h2>` làm phẳng outline.

## Thứ tự làm

1. `config/brand.ts` thêm `url`
2. `lib/seo.ts`
3. Root layout: metadata đầy đủ + `viewport.themeColor` + Organization/WebSite JsonLd
4. `npm i -D schema-dts`; `components/seo/JsonLd.tsx`; `lib/seo/schema.ts`
5. `app/robots.ts`, `app/sitemap.ts`, `app/manifest.ts`
6. `app/not-found.tsx` (+ `error.tsx`, `global-error.tsx`)
7. `buildMetadata` cho 8 route tĩnh + `/hoi-dap`
8. `generateMetadata` 3 route dynamic (dùng query đã bọc `cache()`)
9. `Breadcrumb.tsx`: BreadcrumbList + semantic `<ol>/<li>`
10. Product / NewsArticle / store ItemList / FAQPage JSON-LD
11. `app/opengraph-image.tsx` + `app/tin-tuc/[slug]/opengraph-image.tsx` + font asset
12. Header a11y + heading audit

## Verify sau deploy

- `curl /robots.txt` và `/sitemap.xml` trên domain production
- Rich Results Test: 1 product, 1 article, 1 trang có breadcrumb
- Facebook Sharing Debugger + LinkedIn Post Inspector cho `/` và 1 bài viết (đây là bài test cho vấn đề
  `next/og` trên Netlify)
- `curl -I` route OG → kiểm `Content-Type: image/png`
- `curl -I /admin` → có `X-Robots-Tag: noindex`
- Tạo property Search Console + submit sitemap
