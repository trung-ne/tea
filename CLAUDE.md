# Oolong Gia Gia — dự án clone yihetang.com.vn (rebrand động)

## Bối cảnh
Site tham chiếu: https://yihetang.com.vn/ — site marketing/nhượng quyền trà sữa (KHÔNG có
giỏ hàng/thanh toán). Mục tiêu: dựng lại **toàn bộ tính năng & cấu trúc trang** bằng Next.js,
nhưng thay toàn bộ thương hiệu (tên, logo, màu, thông tin liên hệ...) bằng một cấu hình
thương hiệu **duy nhất, tập trung, có thể đổi bất cứ lúc nào**.

**Thương hiệu thật: `Oolong Gia Gia`** (thường gọi tắt "Gia Gia"). `config/brand.ts` hiện còn giá
trị placeholder `"Demo Tea"` → **rebrand là bước 0 của giai đoạn 2**, xem `PROGRESS.md`.
Không hard-code "Yi He Tang", "Demo Tea", hay "Oolong Gia Gia" rải rác trong JSX — tất cả qua `BRAND`.

### Nhận diện thương hiệu Oolong Gia Gia
Màu chủ đạo là **xanh dương đậm** (nền menu/biển hiệu), điểm nhấn **cam** (poster khuyến mãi) và
**vàng gold**; mascot là giọt trà màu **xanh cyan**.

| Token | Hex | Dùng cho |
|---|---|---|
| `--brand-primary` | `#1B3C8E` | Xanh dương đậm — nền menu, header, CTA chính |
| `--brand-primary-dark` | `#10265E` | Hover/nền đậm hơn |
| `--brand-primary-light` | `#3E63BE` | Nền nhạt, border active |
| `--brand-accent` | `#4FC3E8` | Cyan — màu mascot, highlight nhẹ |
| `--brand-secondary` | `#F26B21` | Cam — badge khuyến mãi, "hot", CTA phụ |
| `--brand-gold` | `#FFC93C` | Vàng — nhấn "MUA 5 TẶNG 1", giá nổi bật |
| `--brand-cream` | `#F2F6FD` | Nền sáng phớt xanh |
| `--brand-cream-dark` | `#E2EAF8` | Nền khối, placeholder ảnh |
| `--brand-text` | `#0C1B45` | Navy đậm — text chính |
| `--brand-text-muted` | `#4A5A85` | Text phụ |
| `--brand-border` | `#D3DEF5` | Viền |

⚠️ **Hex trên là ước lượng từ ảnh menu/biển hiệu người dùng cung cấp, chưa phải brand guideline
chính thức.** Nếu có file thiết kế gốc thì lấy hex chính xác thay vào. Palette cũ (xanh lá
`#1B9C4B`) là của placeholder Demo Tea — **không còn dùng**.

**Giai đoạn 1 (xong)**: site tĩnh, nội dung trong `data/*.ts`. Sitemap/section xem `PLAN.md`.
**Giai đoạn 2 (đang làm)**: thêm DB (Neon Postgres + Drizzle), khu quản trị `/admin` có đăng nhập,
CRUD nội dung, lưu lead từ form, SEO đầy đủ.

## ⚠️ BẮT BUỘC đọc trước khi code giai đoạn 2
Kế hoạch chi tiết ở **`.claude/plans/demo-tea-admin/`** — đó là source of truth, file này chỉ là
bản rút gọn có tính bắt buộc. **Nếu file này và plan xung đột → plan đúng, và phải sửa file này.**

| Việc | Đọc |
|---|---|
| Bất cứ việc gì | `.claude/plans/demo-tea-admin/README.md` + `PROGRESS.md` (đang ở bước nào) |
| Schema / query / cache | `01-db-schema.md` |
| Route group, `app/layout.tsx` | `02-route-group.md` |
| Login / session / bảo vệ route | `03-auth.md` |
| Màn hình CRUD admin | `04-admin-crud.md` |
| Upload ảnh | `04b-upload-anh.md` |
| Form khách / Netlify Forms | `05-form-netlify.md` |
| Metadata / JSON-LD / sitemap | `06-seo.md` |
| Gặp lỗi lạ, hoặc muốn đề xuất thay đổi kiến trúc | `08-rui-ro-va-follow-up.md` (đọc trước khi đề xuất — nhiều thứ đã bàn và đã loại) |

Có skill riêng cho từng loại việc — dùng skill thay vì tự nhớ:

| Skill | Dùng khi |
|---|---|
| `detail-design` | **Trước khi code**: viết/review DD — mỗi màn hình/tính năng ra **bộ 3 file FE+API+BE** (hoặc 1 file DATA cho schema thuần) |
| `code-from-dd` | **Ngay trước và trong lúc code**: nạp bộ DD (FE/API/BE) + test case của tính năng, map mã mục sang vị trí code, bắt buộc code khớp DD |
| `test-case` | Viết/review/chạy test case từ DD, lập ma trận truy vết, tính coverage |
| `db-schema-change` | Sửa schema, query, migration, cache |
| `admin-crud-entity` | Màn hình admin, Server Action, auth |
| `lead-form` | Form khách, Netlify Forms, màn hình liên hệ |
| `seo-metadata` | Metadata, JSON-LD, sitemap, thêm trang public |
| `brand-page-builder` | Trang public, section, rebrand |
| `pre-commit-check` | **Trước khi báo xong**: cổng chất lượng (type/lint + 10 grep invariant + đối chiếu DD) |

### Luồng chuẩn cho 1 hạng mục công việc
```
detail-design (viết bộ 3 FE/API/BE)  →  (review)  →  code-from-dd (nạp DD + TC)  →  code  →  test-case  →  pre-commit-check
```
DD và test case lưu trong repo:
```
doc/DD-<VÙNG>-<NNN>[-FE|API|BE]-<ten-ngan>.md   vùng: PUB | ADM | API | BE | DATA | INFRA
test-case/TC-<VÙNG>-<NNN>-<ten-ngan>.md
```
**Mỗi màn hình/tính năng ra đúng 3 file** (FE + API + BE), cùng số `NNN`. Ngoại lệ: thay đổi schema
thuần không gắn 1 màn hình cụ thể → 1 file `DD-DATA-<NNN>`. Việc nhỏ (sửa 1 dòng, đổi text) **không
cần** DD.

### ⚠️ BẮT BUỘC: dùng skill `code-from-dd` trước khi code bất cứ màn hình/API/schema nào
Không tự grep tay rồi code — gọi skill `code-from-dd`, nó sẽ:
1. Tìm bộ DD (FE+API+BE hoặc DATA) + TC cho tính năng
2. Nếu thiếu 1 trong 3 → dừng, gọi `detail-design` bổ sung trước
3. Map từng mã mục (`UI`/`VAL`/`FLW`/`ERR`/`SEC`/`DB`/`CAC`/`SEO`) sang đúng file code sẽ viết
4. Lệch với DD khi code → **sửa DD trước** (bump version), không âm thầm code khác đi
5. Code xong → chạy lại TC, ma trận truy vết phải 100%

Bộ DD đã có sẵn (tham khảo trước khi đụng vào các entity này):
- `doc/DD-DATA-001-schema-tong-the.md` — toàn bộ 11 bảng, đặc biệt `product_variants` (giá theo size)
  và `promotions` (khuyến mãi động, có CRUD) · TC: `test-case/TC-DATA-001-schema-tong-the.md`
- `doc/DD-ADM-001-FE-quan-ly-san-pham.md` + `doc/DD-API-001-san-pham-actions.md` +
  `doc/DD-BE-001-san-pham-data.md` — màn quản lý sản phẩm, mẫu chuẩn cho form có mảng lồng
  (`VariantRepeater`, submit JSON string, `db.batch()` thay transaction) ·
  TC: `test-case/TC-ADM-001-quan-ly-san-pham.md`
- `doc/DD-ADM-002-FE-quan-ly-khuyen-mai.md` + `doc/DD-API-002-khuyen-mai-actions.md` +
  `doc/DD-BE-002-khuyen-mai-data.md` — màn quản lý khuyến mãi, mẫu chuẩn cho `revalidate*()` lan rộng
  nhiều route cùng lúc · TC: `test-case/TC-ADM-002-quan-ly-khuyen-mai.md`

## Phiên bản Next.js đang dùng (quan trọng)
Dự án dùng **Next.js 16.2.12 + React 19 + Tailwind v4** — khác nhiều so với Next.js đời cũ:
- `params` và `searchParams` trong page/layout là **Promise**, luôn `await` trước khi dùng:
  `export default async function Page({ params }: { params: Promise<{ slug: string }> })`.
- **`middleware.ts` đã bị đổi tên thành `proxy.ts`** (export tên `proxy`, không phải `middleware`).
  `proxy` chạy trên runtime `nodejs` và **không config được** — đừng viết `export const runtime = "edge"`.
  Config flag cũng đổi: `skipMiddlewareUrlNormalize` → `skipProxyUrlNormalize`.
- Tailwind v4 cấu hình qua CSS (`@theme inline` trong `app/globals.css`) — **`tailwind.config.ts`
  KHÔNG tồn tại trong dự án này**. Biến màu brand khai trong `:root` và map qua `@theme inline`.
- `themeColor` thuộc `export const viewport`, không thuộc `metadata`.
- **Trước khi dùng API nào thấy "lạ" so với kiến thức cũ, ĐỌC `node_modules/next/dist/docs/01-app/`
  trong project.** Đây là lệnh, không phải gợi ý — Next 16 đổi nhiều thứ.

## Tech stack bắt buộc
- Next.js (App Router) + TypeScript strict, React Server Components mặc định, `"use client"` chỉ khi
  cần state/interactivity (form, modal, carousel, dropdown...).
- **Neon Postgres + Drizzle ORM** (`@neondatabase/serverless`, driver HTTP). Driver này
  **không có `db.transaction()`** — dùng `db.batch()`.
- **Auth tự viết**: bcryptjs + jose JWT trong httpOnly cookie. Không thêm NextAuth/Clerk/better-auth.
- Tailwind CSS cho toàn bộ styling. Không viết CSS module/styled-components song song.
- shadcn/ui làm nền cho component. Luôn `npx shadcn add <component>` thay vì tự viết lại từ đầu.
- react-hook-form + zod (**v4**: dùng `z.email()`, `z.uuid()`, không `z.string().email()`) cho mọi form.
- next/image cho toàn bộ ảnh. Ảnh do admin upload đi qua `lib/storage/*` (Netlify Blobs).
- framer-motion cho animation + lenis cho smooth scroll + gsap cho pin/scrub.

## Kiến trúc dữ liệu & backend
**1 ứng dụng Next.js duy nhất — KHÔNG tách backend riêng.** Đã cân nhắc và loại bỏ; lý do đầy đủ ở
`08-rui-ro-va-follow-up.md` Phần C. Đừng đề xuất lại mà không đọc phần đó trước.

```
RSC (mặc định)      → gọi lib/queries/* → Drizzle → Neon        [đọc dữ liệu]
Server Actions      → CRUD admin                                 [ghi dữ liệu admin]
Route Handlers      → CHỈ 3 việc: /api/leads, /api/admin/upload, /api/media/[...key]
proxy.ts            → chặn /admin/* + set X-Robots-Tag
```

- **DB là nguồn duy nhất** cho products(+cat, **+variants theo size**), news(+cat), stores, faqs(+cat),
  **promotions**, contact_submissions. Sản phẩm **không có cột `price`** — giá nằm ở `product_variants`
  (menu thật có món 1 giá, món 2 giá L/XL — xem `01-db-schema.md` mục 2.1).
- **`data/about.ts` và `data/franchise.ts` giữ static** (brand copy, ít đổi) — quyết định có chủ đích.
- Cache: `unstable_cache` + `revalidateTag`/`revalidatePath`. **KHÔNG bật `cacheComponents`/`"use cache"`**
  (Netlify chưa chắc hỗ trợ `cacheHandlers` — xem `01-db-schema.md`).

## 8 quy tắc BẤT BIẾN — vi phạm là bug, không phải style

1. **Không page/component nào import `lib/db` trực tiếp.** Mọi truy cập DB qua `lib/queries/*`.
   Đây cũng là đường lui nếu sau này cần tách BE.
2. **`requireAdmin()` là dòng đầu tiên của MỌI Server Action trong admin.** Layout không phải ranh
   giới bảo mật (không đảm bảo chạy lại khi client-side navigate; Server Action bị POST trực tiếp được).
3. **Mọi mutation phải gọi hàm `revalidate*()` tương ứng trong `lib/cache.ts`.** Quên = "admin sửa rồi
   mà web không đổi" — bug số 1 dễ xảy ra nhất của dự án này.
4. **`redirect()` / `notFound()` phải ở NGOÀI `try/catch`.** Chúng báo hiệu bằng cách throw; đặt trong
   `try` sẽ bị `catch` nuốt và trả lỗi giả trong khi thực ra đã lưu thành công.
5. **Validate lại bằng zod ở server**, kể cả khi client đã validate. Schema dùng chung đặt ở
   `lib/validations/*.ts` — file đó **chỉ được import `zod`**, không bao giờ import `lib/db`.
6. **Không `any`.** Không `as` để lách type. Type/interface cho mọi data model trong `types/`.
7. **Không hard-code text thương hiệu** — luôn `import { BRAND } from "@/config/brand"`.
8. **Không log payload của form/lead** (`contact_submissions` chứa PII: tên, điện thoại, email).
   `console.error(error)` được; `console.error(error, values)` không được.

### Các quy tắc trên được enforce tự động
`.claude/settings.json` có PostToolUse hook chạy `.claude/hooks/check-invariants.mjs` sau **mỗi**
Write/Edit vào file `.ts`/`.tsx`. Nó **chặn** (feed lỗi lại để sửa) khi phát hiện: `any`, `middleware.ts`,
`data-netlify` trong form React, import `lib/db` từ page/component, `"use client"` import module
server-only, Server Action admin thiếu `requireAdmin()`, mutation không `revalidate`, `console.log`,
zod API cũ, hard-code tên brand, `getStore()` ở module scope. Cảnh báo (không chặn):
`redirect()` trong `try{}`, số duration rời rạc trong `transition={{}}`, hex màu brand trong JSX.

**Không lách hook.** Nếu hook báo sai (false positive) thì sửa rule trong file hook và nói cho người
dùng biết — đừng viết code vòng qua nó.

## Hệ thống thương hiệu động (bắt buộc)
- Một file cấu hình duy nhất: `config/brand.ts` export object `BRAND` (tên, tagline, hotline,
  email, địa chỉ, giờ làm việc, social links, logo, số liệu nổi bật, `url` canonical).
- Màu thương hiệu là CSS variables trong `:root` của `app/globals.css` (bảng token ở mục "Nhận diện
  thương hiệu" trên), map sang utility Tailwind qua khối `@theme inline`
  (`--color-brand-primary: var(--brand-primary)`).
  **Đổi brand = sửa `config/brand.ts` + khối `:root`. Không sửa component nào.**
- Mọi text hiển thị thương hiệu (tên, tagline, hotline...) phải import từ `BRAND`.
- **Không hard-code hex màu trong component** — dùng class `brand-*`. Ngoại lệ duy nhất:
  `app/opengraph-image.tsx` (next/og không đọc được CSS variable) — phải có comment nói rõ.
- `.claude/hooks/check-invariants.mjs` chặn tự động khi phát hiện hard-code tên brand hoặc hex màu
  brand. Rebrand lần sau: sửa mảng `BRAND_NAMES` ở đầu file hook đó.

## Nội dung là dữ liệu, không hard-code trong trang
- Products/news/stores/faqs nằm trong **DB**, truy cập qua `lib/queries/*`. Thêm nội dung mới =
  thêm 1 record trong `/admin`, không tạo route thủ công, không sửa code.
- `data/about.ts`, `data/franchise.ts` vẫn là typed array trong code (giữ static có chủ đích).
- Giữ nguyên cấu trúc danh mục/nhóm nội dung như site gốc (xem `PLAN.md`) nhưng nội dung text là
  placeholder hợp lý cho "Demo Tea" — **không copy nguyên văn bài viết/mô tả của yihetang.com.vn**.

## Quy ước animation (bắt buộc)
- Mọi hằng số animation (duration, easing, stagger, variants) khai báo DUY NHẤT trong
  `lib/animations.ts` — không viết số/easing-curve rời rạc trong component
  (không `transition={{ duration: 0.4 }}` tuỳ tiện trong JSX).
- Cấu trúc `lib/animations.ts`: `EASING` (smooth/cinematic/snappy), `DURATION`
  (fast/normal/slow/hero), `STAGGER` (fast/normal/slow), và variant dùng chung (`fadeUp`,
  `fadeIn`, `slideLeft`, `slideRight`, `clipReveal`, `staggerContainer(stagger, delay)`).
- Component animation dùng chung ở `components/shared/`, tái sử dụng thay vì viết `motion.div` tay:
  `AnimatedSection`, `CharReveal`, `ImageReveal`/`ParallaxImageReveal`, `StaggerContainer`/`StaggerItem`,
  `ParallaxBlock`, `Marquee`, `VideoBackground`.
- Tôn trọng `prefers-reduced-motion`: animation là tăng trải nghiệm, **không được chặn nội dung
  hiển thị** nếu JS/motion lỗi hoặc user tắt animation. Đặc biệt `CharReveal` dùng cho `<h1>` —
  text đầy đủ phải có cho crawler.

### Framer Motion vs GSAP — dùng đúng công cụ cho đúng việc
- **Framer Motion**: mặc định cho mọi animation viewport-reveal, stagger, fade/slide, hover/tap.
- **GSAP + ScrollTrigger**: CHỈ dùng cho `pin` (ghim section khi cuộn, vd pinned horizontal-scroll)
  hoặc `scrub` gắn trực tiếp vào % cuộn (zoom-on-scroll). Ép làm bằng Framer Motion sẽ tốn công và
  kém mượt hơn. Xem `components/home/ScrollShowcase.tsx`.
- Component dùng GSAP luôn: `"use client"`, `gsap.registerPlugin(ScrollTrigger)` ở module scope
  (không trong effect), `gsap.context()` trong `useEffect` + `ctx.revert()` khi cleanup để tránh leak
  ScrollTrigger giữa các lần re-render/Fast Refresh.

## Quy ước code
- Cấu trúc component **thực tế** trong repo:
  - `components/ui/` — shadcn, không sửa tay trừ khi cần
  - `components/layout/` — Header, HeaderClient, Footer, FloatingContactButtons
  - `components/home/` — section của trang chủ (**không có `components/sections/`**)
  - `components/shared/` — Breadcrumb, Pagination, ProductCard, NewsCard, StoreCard, PageHero,
    SectionHeader + component animation
  - `components/shared/contact-modals/` — 4 form + `ContactModals` + `context`
  - `components/admin/` — building block của khu quản trị
  - `components/seo/` — JsonLd
- Modal dùng chung (Liên hệ / Báo giá / Tư vấn / Nhượng quyền) implement 1 lần, tái sử dụng qua props.
- Responsive-first (mobile trước) — site gốc nhiều user mobile (nút gọi/Zalo nổi).
- Server component là mặc định. Nếu 1 component cần data + interactivity → **tách 2 file**
  (`X.tsx` async server fetch data + `XClient.tsx` `"use client"` nhận props), đừng biến cả cây thành client.
- Trước khi báo hoàn thành: `npx tsc --noEmit` và `npm run lint` phải xanh.

## Việc KHÔNG được tự ý làm
- **Không tách backend riêng** — đã quyết định. Đọc `08-rui-ro-va-follow-up.md` Phần C trước khi bàn lại.
- Không tải ảnh/nội dung gốc của yihetang.com.vn về dùng trực tiếp.
- Không thêm giỏ hàng/thanh toán — site gốc không có, giữ đúng phạm vi tính năng.
- Không đổi tên "Demo Tea" thành tên thật nào khác trừ khi người dùng yêu cầu — luôn sửa qua
  `config/brand.ts`.
- Không thêm dependency mới ngoài danh sách trong `00-tong-quan.md` mà không hỏi.
- Không thêm attribute `data-netlify` vào `<form>` React — **adapter Netlify sẽ fail build**.
  Form Netlify khai trong `public/__forms.html`.
- Không tích hợp email/CRM thật (Resend/nodemailer/SendGrid) — email thông báo do **Netlify Forms**
  gửi, cấu hình trong dashboard Netlify, không phải trong code.
- Không đổi chiến lược cache sang `"use cache"`/`cacheComponents` mà không đọc `01-db-schema.md`.
