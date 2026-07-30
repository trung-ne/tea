---
name: brand-page-builder
description: Use when adding, editing, or rebranding a public-facing page/section of the Demo Tea marketing site (the Next.js + Tailwind + shadcn clone of yihetang.com.vn). Triggers on "thêm trang", "thêm section", "sửa trang chủ", "đổi thương hiệu", "đổi màu/logo/tên", "rebrand", or changes touching config/brand.ts, app/globals.css brand tokens, components/home/, components/shared/. For admin screens use admin-crud-entity; for DB/query work use db-schema-change; for metadata/JSON-LD use seo-metadata.
---

# Brand Page Builder — Demo Tea

Dùng skill này cho thay đổi **trang public / thương hiệu**. Đọc `CLAUDE.md` và `PLAN.md` trước nếu chưa
có trong context. Khu admin, DB, form khách, SEO có skill riêng — xem `description` ở trên.

## Nguyên tắc cốt lõi

1. **Thương hiệu chỉ sống ở một nơi**: `config/brand.ts`. Không bao giờ gõ tên thương hiệu, hotline,
   địa chỉ, tagline dạng literal trong component — luôn `import { BRAND } from "@/config/brand"`.
2. **Nội dung là data, không phải JSX.**
   - Products / news / stores / faqs → **DB**, đọc qua `lib/queries/*`. Thêm nội dung = thêm record
     trong `/admin`, **không sửa code**.
   - `data/about.ts` (timeline, giá trị cốt lõi, team, báo chí) và `data/franchise.ts` (mô hình, quy
     trình, lợi thế) → vẫn là typed array trong code (giữ static có chủ đích).
   - Không tạo file `.tsx` tay cho từng sản phẩm/bài viết — đã có dynamic route.
3. **Bám sát tính năng gốc**: site gốc không có giỏ hàng/thanh toán/tìm kiếm — không thêm trừ khi được
   yêu cầu rõ.
4. **shadcn trước, tự viết sau**: kiểm `components/ui/` trước khi viết component mới.

## Cấu trúc component thực tế trong repo

```
components/
  ui/                      shadcn — không sửa tay trừ khi cần
  layout/                  Header, HeaderClient, Footer, FloatingContactButtons
  home/                    section của trang chủ  ← KHÔNG có components/sections/
  shared/                  Breadcrumb, Pagination, ProductCard, NewsCard, StoreCard, PageHero,
                           SectionHeader, AwardsStrip, PressCard, TeamCard, Marquee, VideoBackground
                           + animation: AnimatedSection, CharReveal, ImageReveal,
                             ParallaxImageReveal, ParallaxBlock, StaggerContainer, StaggerItem
  shared/contact-modals/   ContactForm, QuoteForm, ConsultationForm, FranchiseForm,
                           ContactModals, context
  products/  stores/  contact/  franchise/     component riêng theo trang
  admin/                   khu quản trị (dùng skill admin-crud-entity)
  seo/                     JsonLd
```

Route public nằm trong **`app/(public)/`** (route group — không xuất hiện trong URL).

## Quy trình thêm một trang/section mới

1. Xác định trang map với mục nào trong sitemap ở `PLAN.md`.
2. Cần data model mới? → dùng skill `db-schema-change` (nếu vào DB) hoặc thêm type trong `types/` +
   mảng trong `data/` (nếu là brand copy static).
3. Build component trong `components/home/` (trang chủ) hoặc `components/<ten-trang>/`. Nhận data qua
   **props** từ page (server component) — **không** import `lib/queries` vào component `"use client"`.
4. Text thương hiệu lấy từ `BRAND`.
5. Ảnh dùng `next/image`. Ảnh do admin upload đi qua `/api/media/...`; ảnh brand tĩnh đặt trong
   `public/`. **Không** tải/dùng lại ảnh từ yihetang.com.vn.
6. Form → tái sử dụng modal chung qua `useContactModals()` từ
   `components/shared/contact-modals/context.tsx` (`openContact()` / `openQuote(productName?)` /
   `openConsultation()`), **không** tạo modal riêng.
7. Animation → dùng component trong `components/shared/` + hằng số từ `lib/animations.ts`.
   Không `motion.div` với số liệu tuỳ tiện. GSAP **chỉ** cho `pin`/`scrub` (xem `CLAUDE.md`).
8. **SEO**: trang mới bắt buộc có `buildMetadata` + vào `app/sitemap.ts` + đúng 1 `<h1>` + breadcrumb.
   → dùng skill `seo-metadata`.
9. Responsive: test **mobile trước** (site gốc nhiều user mobile, có nút gọi/Zalo nổi).
10. Chạy skill `pre-commit-check` trước khi báo xong.

## Server vs client component

Mặc định là server component. Nếu section cần **cả data lẫn interactivity** → **tách 2 file**:
```
XSection.tsx        async server component, await lib/queries/*, render <XSectionClient data={...} />
XSectionClient.tsx  "use client", nhận props, chứa useState/framer-motion/GSAP
```
Đây là pattern của `Header.tsx` / `HeaderClient.tsx`. **Đừng** biến cả cây thành client chỉ vì 1 chỗ
cần `useState` — và **tuyệt đối không** gọi query ở module scope của file `"use client"` (bug đã từng
có ở `ScrollShowcase.tsx`).

## Quy trình đổi thương hiệu (rebrand)

1. Sửa **`config/brand.ts`**: `name`, `tagline`, `hotline`, `hotlineHref`, `email`, `address`,
   `workingHours`, `website`, `url` (canonical origin), `social`, `logo`, `stats`.
2. Sửa khối CSS variables trong **`:root` của `app/globals.css`**: `--brand-primary`,
   `--brand-primary-dark`, `--brand-primary-light`, `--brand-cream`, `--brand-cream-dark`,
   `--brand-gold`, `--brand-text`, `--brand-text-muted`, `--brand-border`.
   ⚠️ **Không có `tailwind.config.ts` trong dự án này** — Tailwind v4 map qua khối `@theme inline`
   trong cùng file `globals.css`.
3. Thay logo trong `public/` (giữ nguyên tên file khai trong `config/brand.ts`).
4. **`app/opengraph-image.tsx` hard-code hex màu** (next/og không đọc được CSS variable) → phải sửa
   tay cùng lúc. Đây là chỗ duy nhất được hard-code màu, và nó có comment nhắc.
5. Nếu brand mới có **tên tiếng Việt có dấu** → phải có font tiếng Việt trong `assets/` cho
   `ImageResponse`, nếu không OG image sẽ ra tofu (font mặc định của next/og là subset Latin).
6. Grep toàn repo tìm tên thương hiệu cũ:
   ```bash
   grep -rn "Demo Tea" app components lib data | grep -v "config/brand.ts"
   ```
   Kết quả phải rỗng.
7. Nội dung trong **DB** (tên sản phẩm, bài viết, FAQ) có thể chứa tên brand → sửa qua `/admin`, không
   phải sửa code. Nhắc người dùng việc này.

## Playwright MCP có sẵn trong môi trường này

Dùng để chụp screenshot đối chiếu bố cục và verify luồng UI (kể cả breakpoint mobile).
**Không** copy nguyên văn hình ảnh/nội dung từ yihetang.com.vn. Khi cần đối chiếu cấu trúc nội dung
trang gốc, `WebFetch` lấy dạng text là đủ (nền tảng gốc render qua builder "linktop.one" nên không lấy
được CSS/màu chính xác).
