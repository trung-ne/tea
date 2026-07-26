---
name: brand-page-builder
description: Use when adding, editing, or rebranding any page/section of the Demo Tea marketing site (the Next.js + Tailwind + shadcn clone of yihetang.com.vn). Triggers on requests like "thêm trang", "thêm sản phẩm/tin tức/cửa hàng", "đổi thương hiệu", "đổi màu/logo/tên", "sửa danh mục", "thêm form", or any change touching config/brand.ts, data/*.ts, or components/sections.
---

# Brand Page Builder — Demo Tea (yihetang.com.vn clone)

Dùng skill này cho MỌI thay đổi liên quan đến nội dung trang hoặc thương hiệu trong dự án
này. Luôn đọc `CLAUDE.md` và `PLAN.md` ở root trước khi bắt đầu nếu chưa có trong context.

## Nguyên tắc cốt lõi
1. **Thương hiệu chỉ sống ở một nơi**: `config/brand.ts`. Không bao giờ gõ tên thương hiệu,
   hotline, địa chỉ, tagline dạng literal string trong component/page — luôn `import { BRAND }
   from "@/config/brand"`.
2. **Nội dung là data, không phải JSX**: sản phẩm, tin tức, cửa hàng, mô hình nhượng quyền nằm
   trong `data/*.ts`. Thêm/sửa nội dung nghĩa là thêm/sửa 1 phần tử trong mảng, KHÔNG tạo trang
   `.tsx` tay cho từng sản phẩm/bài viết — dùng dynamic route (`app/san-pham/[slug]/page.tsx`...).
3. **Bám sát tính năng gốc, không thêm/bớt phạm vi**: site gốc không có giỏ hàng/thanh toán —
   không thêm các tính năng đó trừ khi được yêu cầu rõ.
4. **shadcn trước, tự viết sau**: kiểm tra `components/ui` đã có component phù hợp
   (Dialog, Tabs, Select, Sheet, Accordion, Form...) trước khi viết component mới từ đầu.

## Quy trình khi thêm một trang/section mới
1. Xác định trang này map với mục nào trong sitemap ở `PLAN.md` (Trang chủ / Về chúng tôi /
   Sản phẩm / Tin tức / Hệ thống cửa hàng / Nhượng quyền / Liên hệ).
2. Nếu cần data model mới, thêm type trong `types/` và mảng dữ liệu trong `data/`.
3. Build component trong `components/sections/<TenSection>.tsx`, chỉ nhận data qua props hoặc
   import trực tiếp từ `data/`, không hard-code.
4. Text thương hiệu (tên, hotline, tagline...) lấy từ `BRAND`, không gõ tay.
5. Ảnh dùng `next/image`, đường dẫn trong `public/images/...`; nếu chưa có ảnh thật, dùng ảnh
   placeholder trung tính (không lấy ảnh từ yihetang.com.vn).
6. Nếu section có form (liên hệ, báo giá, tư vấn, đăng ký nhượng quyền), tái sử dụng modal chung
   trong `components/shared/ContactModals.tsx` thay vì tạo modal riêng.
7. Nếu section cần animation/scroll-reveal, dùng component trong `components/shared/`
   (`AnimatedSection`, `CharReveal`, `ImageReveal`/`ParallaxImageReveal`, `StaggerContainer` +
   `StaggerItem`) và hằng số từ `lib/animations.ts` — không viết `motion.div` với số liệu
   tuỳ tiện. Tham khảo pattern ở `C:\Users\USER\Documents\pho\pho-restaurant` (đặc biệt
   `components/home/HeroSection.tsx`, `components/home/OriginSection.tsx`,
   `components/shared/CharReveal.tsx`, `lib/animations.ts`) nếu cần ví dụ cụ thể.
8. Kiểm tra responsive: site gốc ưu tiên mobile (nút gọi/Zalo/Messenger nổi góc màn hình) — luôn
   test breakpoint mobile trước.
9. Sau khi code xong, chạy `npm run lint` / `npm run build` (hoặc lệnh tương ứng) để chắc chắn
   không có lỗi type trước khi báo hoàn thành.

## Quy trình khi đổi thương hiệu (rebrand)
1. Sửa DUY NHẤT `config/brand.ts`: name, tagline, hotline, email, địa chỉ, giờ làm việc, social
   links, số liệu (số cửa hàng, năm thành lập...), đường dẫn logo.
2. Sửa khối CSS variables màu thương hiệu trong `app/globals.css` (không hard-code hex trong
   component — mọi màu brand phải qua class Tailwind `brand-*` map tới biến CSS).
3. Thay file logo trong `public/brand/logo.*` (giữ nguyên tên file/kích thước khai báo trong
   `config/brand.ts` để không phải sửa component nào khác).
4. Sau khi đổi, grep toàn repo tìm chuỗi tên thương hiệu cũ để đảm bảo không còn sót literal
   string nào ngoài `config/brand.ts` và test fixtures.

## Không có Playwright MCP trong môi trường này
Không dùng tool trình duyệt để so khớp pixel với yihetang.com.vn. Khi cần đối chiếu nội dung/cấu
trúc trang gốc, dùng `WebFetch` để lấy nội dung dạng text/markdown (không lấy được CSS/màu chính
xác — nền tảng gốc render qua builder "linktop.one"). Nếu người dùng bật Playwright MCP sau này,
có thể dùng để chụp screenshot đối chiếu bố cục, nhưng không copy nguyên văn hình ảnh/nội dung.
