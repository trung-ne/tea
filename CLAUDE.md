# Demo Tea — dự án clone yihetang.com.vn (rebrand động)

## Bối cảnh
Site tham chiếu: https://yihetang.com.vn/ — site marketing/nhượng quyền trà sữa (KHÔNG có
giỏ hàng/thanh toán). Mục tiêu: dựng lại **toàn bộ tính năng & cấu trúc trang** bằng Next.js,
nhưng thay toàn bộ thương hiệu (tên, logo, màu, thông tin liên hệ...) bằng một cấu hình
thương hiệu **duy nhất, tập trung, có thể đổi bất cứ lúc nào** — hiện tại dùng placeholder
`"Demo Tea"`. Không được hard-code tên "Yi He Tang" hay "Demo Tea" rải rác trong JSX.

Xem chi tiết sitemap/tính năng trong `PLAN.md`.

## Phiên bản Next.js đang dùng (quan trọng)
Dự án dùng **Next.js 16 + React 19 + Tailwind v4** — khác nhiều so với Next.js đời cũ:
- `params` và `searchParams` trong page/layout là **Promise**, luôn `await` trước khi dùng:
  `export default async function Page({ params }: { params: Promise<{ slug: string }> })`.
- Tailwind v4 cấu hình chủ yếu qua CSS (`@theme` trong `app/globals.css`), không phải file
  `tailwind.config.ts` kiểu cũ — biến màu brand khai báo trong khối `@theme`.
- Trước khi dùng API nào thấy "lạ" so với kiến thức cũ về Next.js, kiểm tra
  `node_modules/next/dist/docs/01-app/` trong project để tránh giả định sai.

## Tech stack bắt buộc
- Next.js (App Router) + TypeScript, React Server Components mặc định, `"use client"` chỉ khi
  cần state/interactivity (form, modal, carousel, dropdown...).
- Tailwind CSS cho toàn bộ styling. Không viết CSS module/styled-components song song.
- shadcn/ui làm nền cho component (Button, Dialog, Select, Tabs, Accordion, Sheet cho mobile
  nav, Form...). Luôn `npx shadcn add <component>` thay vì tự viết lại từ đầu.
- react-hook-form + zod cho mọi form (liên hệ, báo giá, tư vấn, đăng ký nhượng quyền).
- next/image cho toàn bộ ảnh (ảnh thật của brand mới sẽ do người dùng cung cấp sau; trong lúc
  chưa có, dùng ảnh placeholder/generic, KHÔNG tải/dùng lại ảnh chụp từ yihetang.com.vn).
- framer-motion cho animation/micro-interaction + lenis cho smooth scroll (tham khảo cách dùng
  ở `C:\Users\USER\Documents\pho\pho-restaurant`). Xem quy ước animation ở mục riêng bên dưới.

## Quy ước animation (bắt buộc — tham khảo pho-restaurant)
- Mọi hằng số animation (duration, easing, stagger, variants) khai báo DUY NHẤT trong
  `lib/animations.ts` — không viết số/easing-curve rời rạc trong component
  (không `transition={{ duration: 0.4 }}` tuỳ tiện trong JSX).
- Cấu trúc gợi ý cho `lib/animations.ts`: `EASING` (smooth/cinematic/snappy), `DURATION`
  (fast/normal/slow/hero), `STAGGER` (fast/normal/slow), và các variant dùng chung (`fadeUp`,
  `fadeIn`, `slideLeft`, `slideRight`, `clipReveal`, `staggerContainer(stagger, delay)`).
- Component animation dùng chung đặt ở `components/shared/`, tái sử dụng thay vì viết
  `motion.div` tay ở từng section:
  - `AnimatedSection` — fade/slide-in khi cuộn tới (`whileInView`, `viewport:{once:true}`).
  - `CharReveal` — hiệu ứng "gõ chữ"/reveal từng ký tự cho heading (dùng cho hero, storytelling).
  - `ImageReveal` / `ParallaxImageReveal` — ảnh xuất hiện dạng clip-path + parallax nhẹ khi cuộn.
  - `StaggerContainer` / `StaggerItem` — stagger cho danh sách/grid (sản phẩm, tin tức, timeline).
  - `PageTransition` — chuyển trang mượt (route transition).
  - `ScrollProgress` — thanh tiến trình cuộn trang (tuỳ chọn, dùng cho trang dài như Nhượng quyền/Về chúng tôi).
- Tôn trọng `prefers-reduced-motion`: animation là tăng trải nghiệm, không được chặn nội dung
  hiển thị nếu JS/motion lỗi hoặc user tắt animation.

### Framer Motion vs GSAP — dùng đúng công cụ cho đúng việc
- **Framer Motion**: mặc định cho mọi animation viewport-reveal, stagger, fade/slide, hover/tap
  (AnimatedSection, CharReveal, StaggerContainer/Item, ImageReveal/ParallaxImageReveal...).
- **GSAP + ScrollTrigger**: CHỈ dùng cho hiệu ứng cuộn kiểu `pin` (ghim section khi cuộn, ví dụ
  pinned horizontal-scroll) hoặc `scrub` gắn trực tiếp vào % cuộn (zoom-on-scroll, sprite-frame
  scrub) — đây là 2 tính năng GSAP ScrollTrigger dựng sẵn, ép làm bằng Framer Motion sẽ tốn công
  và kém mượt hơn. Xem `components/home/ScrollShowcase.tsx` (tham khảo kỹ thuật thật từ
  koithe.com: `pin` + `scrub: true` cho horizontal scroll, `scale` scrub cho zoom reveal).
- Component dùng GSAP luôn: `"use client"`, gọi `gsap.registerPlugin(ScrollTrigger)` ở module
  scope (không phải trong effect), dùng `gsap.context()` trong `useEffect` và `ctx.revert()` khi
  cleanup để tránh leak ScrollTrigger giữa các lần re-render/Fast Refresh.

## Hệ thống thương hiệu động (bắt buộc)
- Một file cấu hình duy nhất: `config/brand.ts` export object `BRAND` (tên, tagline, hotline,
  email, địa chỉ, giờ làm việc, social links, logo path, số liệu nổi bật...).
- Màu thương hiệu khai báo dạng CSS variables (`--brand-primary`, `--brand-secondary`...) trong
  `app/globals.css`, ánh xạ vào Tailwind qua `tailwind.config.ts` (`colors.brand.DEFAULT` v.v.).
  Đổi brand = sửa 1 file config + 1 khối biến CSS, không sửa component.
- Mọi text hiển thị thương hiệu (tên, tagline, hotline...) phải import từ `BRAND`, không gõ
  literal trong component.

## Nội dung là dữ liệu, không hard-code trong trang
- Sản phẩm, danh mục sản phẩm, tin tức, cửa hàng, mô hình nhượng quyền... định nghĩa trong
  `data/*.ts` (typed arrays), page chỉ render từ data. Thêm sản phẩm/tin tức mới = thêm 1 item
  trong data file, không tạo route thủ công.
- Giữ nguyên cấu trúc danh mục/nhóm nội dung như site gốc (xem `PLAN.md`) nhưng nội dung text
  có thể là placeholder hợp lý cho "Demo Tea" — không copy nguyên văn bài viết/mô tả của
  yihetang.com.vn.

## Quy ước code
- Không dùng `any`. Định nghĩa type/interface cho mọi data model trong `types/` hoặc cạnh data.
- Component chia theo: `components/ui` (shadcn, không sửa tay trừ khi cần), `components/layout`
  (Header, Footer, MobileNav, FloatingContactButtons), `components/sections` (Hero, ProductGrid,
  StoreLocator...), `components/shared` (Breadcrumb, Pagination, ProductCard, NewsCard...).
- Modal dùng chung (Liên hệ / Yêu cầu báo giá / Tư vấn / Đăng ký nhượng quyền) implement 1 lần,
  tái sử dụng qua props, không copy-paste cho từng trang.
- Responsive-first (mobile trước), vì site gốc có nhiều người dùng mobile (nút gọi/Zalo nổi).
- Không thêm backend/database nếu không được yêu cầu — form submit tạm thời log hoặc gọi Next
  Route Handler stub; không tự ý tích hợp email/CRM thật.

## Việc KHÔNG được tự ý làm
- Không tải ảnh/nội dung gốc của yihetang.com.vn về dùng trực tiếp.
- Không thêm giỏ hàng/thanh toán — site gốc không có, giữ đúng phạm vi tính năng.
- Không đổi tên "Demo Tea" thành tên thật nào khác trừ khi người dùng yêu cầu — luôn sửa qua
  `config/brand.ts`.
