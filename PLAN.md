# PLAN — Demo Tea (clone yihetang.com.vn, thương hiệu động)

> Nguồn tham chiếu: https://yihetang.com.vn/ (khảo sát qua WebFetch ngày 2026-07-26; site
> không có Playwright MCP để đối chiếu pixel-perfect, xem ghi chú giới hạn ở cuối file).
> Site gốc là site **marketing/nhượng quyền**, KHÔNG có giỏ hàng/thanh toán/đăng nhập.

## 1. Sitemap cần dựng lại

| Trang | URL gợi ý (Next.js) | Ghi chú |
|---|---|---|
| Trang chủ | `/` | Hero (video/ảnh nền + char-reveal headline), **Origin/Story section** (câu chuyện thương hiệu, scroll-reveal), giới thiệu ngắn, sản phẩm nổi bật, **Concept/Kitchen section** (quy trình pha chế — storytelling bằng ảnh split-section), gallery cửa hàng, hệ thống cửa hàng rút gọn, tin tức, CTA hợp tác |
| Về chúng tôi | `/ve-chung-toi` | PageHero, giới thiệu, tầm nhìn, timeline lịch sử thương hiệu (stagger reveal), sứ mệnh, giá trị cốt lõi, **đội ngũ (TeamCard)**, **báo chí nhắc đến / giải thưởng (PressCard, AwardsStrip)**, gallery ảnh (parallax), trách nhiệm xã hội |
| Sản phẩm (listing) | `/san-pham` | Tabs/danh mục, grid sản phẩm, phân trang |
| — theo danh mục | `/san-pham/danh-muc/[slug]` | Trà Sữa Đậm vị, Trà Sữa Healthy, Trà Kem Cheese, Trà Trái Cây, Cà Phê, Trà Nguyên Chất, Topping, Sản Phẩm Nổi Bật |
| Chi tiết sản phẩm | `/san-pham/[slug]` | Breadcrumb, ảnh, tên, giá, mô tả ngắn, sản phẩm liên quan, CTA (báo giá/tư vấn) |
| Tin tức (listing) | `/tin-tuc` | Danh mục: Sản phẩm, Tin nhượng quyền, Tin thương hiệu, Ưu đãi - khuyến mãi |
| Chi tiết tin tức | `/tin-tuc/[slug]` | Breadcrumb, nội dung bài viết, bài liên quan |
| Hệ thống cửa hàng | `/he-thong-cua-hang` | Dropdown lọc theo tỉnh/thành, danh sách cửa hàng (tên, địa chỉ, SĐT, ảnh), đếm tổng số cửa hàng |
| Nhượng quyền | `/nhuong-quyen` | 2 mô hình đầu tư, 4 lợi thế thương hiệu, quy trình hợp tác (mốc từng bước), quyền lợi, form đăng ký |
| Liên hệ | `/lien-he` | Thông tin liên hệ, form liên hệ, giờ làm việc, mạng xã hội |

## 2. Thành phần dùng chung (toàn site)

- **Header**: logo (từ `BRAND`), menu chính + submenu (Sản phẩm, Tin tức có dropdown), CTA
  hotline nổi bật, hamburger + Sheet (shadcn) cho mobile.
- **Footer**: thông tin liên hệ, giờ làm việc, link nhanh, mạng xã hội, copyright — tất cả từ
  `BRAND`.
- **Nút nổi góc màn hình**: Gọi hotline / Zalo / Messenger (giữ hành vi UX của site gốc).
- **3 modal dùng chung** (react-hook-form + zod, shadcn Dialog):
  1. Liên hệ chung — tên, SĐT, email, địa chỉ, ghi chú.
  2. Yêu cầu báo giá — tên sản phẩm/dịch vụ, tên khách, SĐT, email.
  3. Tư vấn nhanh — tên, SĐT.
  4. (Nhượng quyền) Đăng ký hợp tác — tên, SĐT, email, địa chỉ, ghi chú — có thể tái dùng modal 1
     với heading khác, hoặc form riêng trong trang `/nhuong-quyen`.
- **Breadcrumb**, **Pagination**, **ProductCard**, **NewsCard**, **StoreCard**: component
  `components/shared`, nhận data qua props.
- **VideoBackground**: nền video/ảnh (poster fallback nếu chưa có video thật) cho Hero/Origin/
  Kitchen section — video KHÔNG bắt buộc có ngay, luôn có `poster` ảnh để site không vỡ layout
  khi chưa có file video.
- **PageHero**, **PageIntro**, **PageTransition**, **SectionHeader**: khung chung cho các trang
  con (Về chúng tôi, Nhượng quyền, Tin tức...) để tiêu đề/breadcrumb nhất quán.
- **TeamCard**, **PressCard**, **AwardsStrip**: tăng nhận diện thương hiệu/độ tin cậy — dùng ở
  trang Về chúng tôi (đội ngũ, báo chí nhắc đến, giải thưởng/số liệu nổi bật). Nội dung là
  placeholder hợp lý cho Demo Tea, không copy từ nguồn tham chiếu nào.

## 3. Hệ thống animation & storytelling (tham khảo `pho-restaurant`)

Tham khảo trực tiếp từ dự án `C:\Users\USER\Documents\pho\pho-restaurant` (Etsumi Pho) — đã có
sẵn hệ thống animation Framer Motion + Lenis smooth scroll rất phù hợp để nâng cấp trải nghiệm
và kể chuyện thương hiệu thay vì chỉ là site tĩnh.

**Thư viện**: `framer-motion`, `lenis` (smooth scroll qua `SmoothScrollProvider`), giữ nguyên
`lucide-react` cho icon.

**`lib/animations.ts`** — hằng số dùng chung, không hard-code số liệu animation trong component:
```ts
export const EASING = {
  smooth: [0.25, 0.46, 0.45, 0.94],   // ease-out tiêu chuẩn
  cinematic: [0.76, 0, 0.24, 1],      // dùng cho ảnh reveal, hero
  snappy: [0.4, 0, 0.2, 1],           // hover/tap, material-style
} as const;

export const DURATION = { fast: 0.3, normal: 0.5, slow: 1.1, hero: 1.6 };
export const STAGGER = { fast: 0.07, normal: 0.14, slow: 0.2 };

// variants dùng chung: fadeUp, fadeIn, slideLeft, slideRight, clipReveal,
// staggerContainer(stagger, delay) — xem ví dụ đầy đủ trong pho-restaurant/lib/animations.ts
```

**Component animation dùng chung** (`components/shared/`), port lại cách làm từ pho-restaurant:
- `AnimatedSection` — fade/slide khi cuộn tới (`whileInView`, `viewport:{once:true}`), dùng cho
  hầu hết section thay vì viết `motion.div` tay.
- `CharReveal` — reveal từng ký tự cho heading (hero, storytelling section) — tăng cảm giác cao
  cấp cho tiêu đề thương hiệu.
- `ImageReveal` / `ParallaxImageReveal` — ảnh xuất hiện dạng clip-path + parallax nhẹ.
- `StaggerContainer` + `StaggerItem` — stagger cho grid sản phẩm/tin tức/timeline lịch sử.
- `SplitSection` — bố cục chia đôi ảnh/nội dung, dùng cho storytelling (câu chuyện thương hiệu,
  quy trình pha chế/nguyên liệu).
- `PageTransition`, `ScrollProgress` — chuyển trang mượt + thanh tiến trình cuộn (tuỳ chọn).

**Storytelling — tăng nhận diện thương hiệu** (bổ sung so với bản site gốc yihetang, vốn khá
tĩnh): thêm 2 section kể chuyện vào Trang chủ, theo đúng nhịp điệu Hero → Story → Sản phẩm →
Process → ... của pho-restaurant:
1. **Origin/Story section**: video hoặc ảnh nền tối màu, eyebrow + `CharReveal` heading + đoạn
   mô tả italic ngắn kiểu manifesto ("Vì sao Demo Tea ra đời") + link "Tìm hiểu thêm" sang trang
   Về chúng tôi. Mục tiêu: truyền tải câu chuyện thương hiệu ngay ở trang chủ, không chỉ liệt kê
   sản phẩm.
2. **Concept/Kitchen section**: `SplitSection` ảnh quy trình pha chế/nguyên liệu bên một nửa,
   nội dung + số liệu (vd: "100% nguyên liệu tuyển chọn", "Công thức độc quyền") bên nửa còn lại,
   có `ParallaxImageReveal` khi cuộn.
3. Trang **Về chúng tôi** áp dụng animation mạnh hơn: timeline lịch sử dùng `StaggerContainer`,
   ảnh gallery dùng `ImageReveal`, thêm `TeamCard`/`PressCard`/`AwardsStrip` để tăng độ tin cậy
   thương hiệu (tương tự AwardsStrip/PressCard của pho-restaurant).

**Nguyên tắc**: animation là lớp tăng trải nghiệm — không che nội dung nếu JS lỗi/tắt animation
(`prefers-reduced-motion`), không thay thế SEO/nội dung thật bằng hiệu ứng.

## 4. Data models (`types/` + `data/`)

```ts
// types/product.ts
type ProductCategory = { slug: string; name: string; order: number };
type Product = {
  slug: string; name: string; categorySlug: string;
  price: number; shortDescription: string; image: string;
  featured?: boolean;
};

// types/news.ts
type NewsCategory = { slug: string; name: string };
type NewsArticle = {
  slug: string; title: string; categorySlug: string;
  excerpt: string; content: string; coverImage: string; publishedAt: string;
};

// types/store.ts
type Store = {
  id: string; name: string; province: string; address: string;
  phone: string; image: string;
};

// types/franchise.ts
type FranchiseModel = { key: string; title: string; area: string; description: string; highlights: string[] };
type FranchiseStep = { order: number; title: string; description: string };
```

Dữ liệu mẫu (số lượng đề xuất, không cần khớp tuyệt đối với site gốc):
- 8 danh mục sản phẩm, ~6-10 sản phẩm/danh mục (placeholder tên/giá hợp lý cho trà sữa).
- 4 danh mục tin tức, 3-6 bài mỗi danh mục (nội dung viết mới, không copy nguyên văn).
- Danh sách cửa hàng mẫu theo tỉnh/thành (có thể bắt đầu 10-20 cửa hàng demo, dễ mở rộng).
- 2 mô hình nhượng quyền + quy trình hợp tác 8 bước.

## 5. Hệ thống thương hiệu động

`config/brand.ts`:
```ts
export const BRAND = {
  name: "Demo Tea",
  tagline: "ANYTIME IS TEATIME", // placeholder, đổi tự do
  hotline: "1900 000 000",
  email: "hello@demotea.vn",
  address: "Tầng X, Toà nhà ..., Quận ..., TP...",
  workingHours: "8:30 - 18:00, Thứ 2 - Thứ 7",
  social: { facebook: "#", youtube: "#", tiktok: "#", instagram: "#", zalo: "#" },
  logo: { light: "/brand/logo-light.svg", dark: "/brand/logo-dark.svg" },
  stats: { storesCount: 60, foundedYear: 2019 },
} as const;
```
Màu sắc: khai báo trong `app/globals.css` dạng CSS variables (`--brand-primary`,
`--brand-primary-foreground`, `--brand-secondary`, `--brand-accent`), map vào
`tailwind.config.ts` → `theme.extend.colors.brand`. Toàn bộ component dùng class
`bg-brand`, `text-brand`, `border-brand`... không hard-code hex.

## 6. Tech stack & cấu trúc thư mục

```
app/
  layout.tsx            # Header/Footer/FloatingButtons/Modals provider
  page.tsx              # Trang chủ
  ve-chung-toi/page.tsx
  san-pham/page.tsx
  san-pham/danh-muc/[slug]/page.tsx
  san-pham/[slug]/page.tsx
  tin-tuc/page.tsx
  tin-tuc/[slug]/page.tsx
  he-thong-cua-hang/page.tsx
  nhuong-quyen/page.tsx
  lien-he/page.tsx
  globals.css
config/brand.ts
data/{products,news,stores,franchise}.ts
types/*.ts
lib/
  animations.ts  # EASING/DURATION/STAGGER + variants dùng chung (xem mục 3)
  utils.ts       # cn() helper
components/
  ui/            # shadcn generated
  layout/        # Header, Footer, MobileNav, FloatingContactButtons
  providers/     # SmoothScrollProvider (lenis)
  sections/      # Hero, OriginSection, ConceptSection, FeaturedProducts, AboutTeaser,
                 # StoreGallery, NewsList, FranchiseCTA...
  shared/        # Breadcrumb, Pagination, ProductCard, NewsCard, StoreCard, ContactModals,
                 # AnimatedSection, CharReveal, ImageReveal, ParallaxImageReveal,
                 # StaggerContainer, StaggerItem, VideoBackground, PageHero, PageTransition,
                 # SectionHeader, TeamCard, PressCard, AwardsStrip
public/
  brand/         # logo đổi được
  images/        # ảnh placeholder theo section
  video/         # video nền hero/story (tuỳ chọn, có poster fallback nếu chưa có)
```

Thư viện: `next`, `react`, `typescript`, `tailwindcss`, `shadcn/ui` (Radix primitives đi kèm),
`react-hook-form`, `zod`, `@hookform/resolvers`, `lucide-react` (icon), `embla-carousel-react`
hoặc shadcn `Carousel` cho gallery/slider, `framer-motion` (animation), `lenis` (smooth scroll).

## 7. Lộ trình triển khai (milestones)

1. **M1 — Khởi tạo**: `create-next-app` (TS, Tailwind, App Router), cài shadcn, thiết lập
   `config/brand.ts`, CSS variables màu brand, font chữ, cài `framer-motion`/`lenis` +
   `lib/animations.ts` + `SmoothScrollProvider`.
2. **M2 — Layout khung**: Header (menu + submenu + mobile Sheet), Footer, nút nổi hotline/
   Zalo/Messenger, 3 modal dùng chung, component animation dùng chung (`AnimatedSection`,
   `CharReveal`, `ImageReveal`/`ParallaxImageReveal`, `StaggerContainer`/`StaggerItem`).
3. **M3 — Trang chủ**: Hero (video/ảnh nền + CharReveal), Origin/Story section, About teaser,
   Featured products (stagger), Concept/Kitchen section (split + parallax), Store gallery,
   News preview, Franchise CTA.
4. **M4 — Sản phẩm**: data model, listing + tabs danh mục + pagination, trang chi tiết +
   sản phẩm liên quan.
5. **M5 — Tin tức**: listing + danh mục, trang chi tiết + bài liên quan.
6. **M6 — Hệ thống cửa hàng**: data cửa hàng, dropdown lọc tỉnh/thành, danh sách + đếm tổng.
7. **M7 — Nhượng quyền**: 2 mô hình đầu tư, lợi thế thương hiệu, quy trình 8 bước, form đăng ký.
8. **M8 — Về chúng tôi + Liên hệ**: PageHero, timeline lịch sử (stagger), sứ mệnh/giá trị,
   TeamCard, PressCard/AwardsStrip, gallery (ImageReveal), form liên hệ.
9. **M9 — Hoàn thiện**: responsive polish, SEO metadata (title/description mỗi trang) + JSON-LD
   Schema.org (Restaurant/LocalBusiness tương đương cho brand trà sữa), a11y (focus modal, alt
   ảnh, `prefers-reduced-motion`), lighthouse check, favicon/OG từ `BRAND`.
10. **M10 — QA**: build production, kiểm tra tất cả link nội bộ, test form validation, review
    lại theo `CLAUDE.md`/skill `brand-page-builder`.

## 8. Giới hạn hiện tại & cần người dùng quyết định

- **Không có Playwright MCP** trong phiên này → không thể chụp screenshot/đối chiếu pixel với
  yihetang.com.vn. Đã khảo sát cấu trúc/nội dung qua WebFetch (text). Nếu cần độ khớp bố cục
  cao hơn, có thể bật Playwright MCP sau và dùng skill `brand-page-builder` để đối chiếu thêm.
- Ảnh thật của brand mới **chưa có** → M1-M9 dùng ảnh placeholder trung tính; cần người dùng
  cung cấp ảnh/logo thật trước khi go-live.
- Video nền cho Hero/Origin/Kitchen section (mục 3) là **tuỳ chọn nâng cao** — nếu chưa có video
  thật, dùng `poster` ảnh tĩnh (không vỡ layout, không bắt buộc phải có video ngay ở M3).
- Hệ thống animation/storytelling tham khảo từ `C:\Users\USER\Documents\pho\pho-restaurant` —
  đây là **bổ sung tăng trải nghiệm**, không có trong site gốc yihetang.com.vn (site gốc khá
  tĩnh); nếu muốn giữ đúng 100% "tĩnh như bản gốc", có thể bỏ qua mục 3 khi triển khai.
- Form liên hệ/báo giá/tư vấn/nhượng quyền hiện **chưa có backend thật** — cần quyết định: gửi
  email (Resend/SMTP), lưu Google Sheet, hay tích hợp CRM? Mặc định plan chỉ log/stub.
- Chưa rõ **domain/hosting** triển khai (Vercel là lựa chọn mặc định hợp lý cho Next.js).
- Số lượng cửa hàng/sản phẩm demo là placeholder — cần dữ liệu thật của "Demo Tea" khi có.
