# PROGRESS — tiến độ triển khai

> **Cập nhật file này sau mỗi bước hoàn thành.** Đây là nơi duy nhất biết "đang ở đâu" khi mở lại dự án
> sau nhiều ngày, hoặc khi context của phiên làm việc trước đã mất.

Trạng thái: `[ ]` chưa làm · `[~]` đang làm · `[x]` xong · `[!]` bị block

---

## Bước 0 — Rebrand sang Oolong Gia Gia `[ ]` ⚠️ LÀM TRƯỚC MỌI THỨ
Làm trước để không phải sửa 2 lần (seed data, OG image, JSON-LD đều phụ thuộc brand).
- [ ] `config/brand.ts`: name `"Oolong Gia Gia"`, tagline, email, website, `url`, `logo.mark`, hotline,
      address, social (nếu có link thật)
- [ ] `app/globals.css` khối `:root`: 11 brand token theo bảng trong `CLAUDE.md`
      (thêm mới `--brand-accent` cyan + `--brand-secondary` cam) + map 2 biến mới vào `@theme inline`
- [ ] `data/news.ts`: slug `tin-demo-tea` → `tin-oolong-gia-gia` + `name`
- [ ] `grep -rn "Demo Tea" app components lib data` → phải rỗng
- [ ] `npm run build` + xem lại toàn site bằng mắt (đổi từ xanh lá sang xanh dương là thay đổi lớn)
- [ ] ⚠️ **Chốt với người dùng trước**: hex chính xác (hiện là ước lượng từ ảnh), file logo + mascot

## Bước 0.5 — Chốt 3 gap schema từ menu thật `[ ]` ⚠️ TRƯỚC KHI MIGRATE
Xem `08-rui-ro-va-follow-up.md` Phần B2. Sửa schema sau khi đã có dữ liệu tốn công hơn nhiều.
- [ ] **#17 Giá 2 size (L/XL)** — chốt: 2 cột `price_l`/`price_xl`, hay bảng `product_variants`?
      Ảnh hưởng: `types/product.ts`, `ProductCard`, seed, form admin, JSON-LD (`AggregateOffer`)
- [ ] **#18 Tên tiếng Anh** — thêm `name_en` nullable?
- [ ] **#19 Topping + badge "hot"** — `is_hot boolean`?

## Bước 1 — Deps & config `[ ]`
- [ ] `npm i drizzle-orm @neondatabase/serverless bcryptjs jose @netlify/blobs`
- [ ] `npm i -D drizzle-kit tsx schema-dts`
- [ ] `drizzle.config.ts`
- [ ] `.env` local (Neon connection string + `AUTH_SECRET` + `ADMIN_*`)
- [ ] `.env.example` + sửa `.gitignore` thêm `!.env.example` và `.storage/`
- [ ] 6 npm scripts (`db:generate`/`migrate`/`push`/`studio`/`seed`/`seed:admin`)
- [ ] Quyết định: xoá `pnpm-lock.yaml` + `pnpm-workspace.yaml`? (cần hỏi người dùng)

## Bước 2 — Schema `[ ]`
- [ ] `lib/db/schema.ts` (9 bảng + 2 enum + relations + `deleted_at` cho 4 bảng)
- [ ] `lib/db/index.ts`
- [ ] `npm run db:generate` → review file migration sinh ra
- [ ] `npm run db:migrate` lên Neon

## Bước 3 — Seed `[ ]`
- [ ] `scripts/seed-data/{products,news,stores,faqs}.ts` (copy từ `data/*.ts` + bộ FAQ khởi đầu)
- [ ] `scripts/seed.ts` (upsert theo slug, join content bằng `\n\n`, skip `san-pham-noi-bat`)
- [ ] `scripts/seed-admin.ts`
- [ ] `npm run db:seed` + `npm run db:seed:admin` → verify bằng `db:studio`

## Bước 4 — Data layer `[ ]`
- [ ] `lib/cache-tags.ts`, `lib/cache.ts` (6 hàm revalidate)
- [ ] `lib/content.ts` (`toParagraphs`), `lib/slugify.ts`, `lib/constants.ts` (`FEATURED_CATEGORY`)
- [ ] `lib/db/helpers.ts` (`notDeleted`), `lib/db/slug.ts` (`uniqueSlug`)
- [ ] `lib/queries/{products,news,stores,faqs}.ts` + `lib/queries/admin/*`
- [ ] `types/faq.ts` + bổ sung type ở `types/{news,product,store}.ts`
- [ ] Smoke test bằng `scripts/check.ts` tạm rồi xoá

## Bước 5 — Tách route group `(public)` `[ ]` ⚠️ COMMIT RIÊNG
- [ ] `app/(public)/layout.tsx` (chuyển chrome từ root layout)
- [ ] Rút gọn `app/layout.tsx` về document shell
- [ ] `git mv` 10 page vào `app/(public)/`
- [ ] `npm run build` xanh + click **cả 10 URL**
- [ ] Kiểm mobile Sheet nav, dropdown, Lenis smooth scroll, GSAP `ScrollShowcase`

## Bước 6 — Sửa 3 component blocker (vẫn dùng `data/*.ts`) `[ ]`
- [ ] `Header.tsx` (async server) + `HeaderClient.tsx` (`"use client"`, nhận props)
- [ ] `ScrollShowcase.tsx` nhận `products` qua props, xoá gọi module scope
- [ ] `NewsCard.tsx` nhận `article.categoryName`
- [ ] Build xanh, UI **không đổi 1 pixel**

## Bước 7 — Đổi nguồn sang DB `[ ]` ⚠️ Từ đây build cần `DATABASE_URL`
- [ ] `app/(public)/page.tsx` + `FeaturedProducts` + `NewsPreview` + `ScrollShowcase` props
- [ ] `ProductsListing.tsx`, `san-pham/page.tsx`, `san-pham/[slug]`, `san-pham/danh-muc/[slug]`
- [ ] `tin-tuc/page.tsx`, `tin-tuc/[slug]`
- [ ] `he-thong-cua-hang/page.tsx`
- [ ] `Header.tsx` + `Footer.tsx` dùng query
- [ ] Xoá `data/{products,news,stores}.ts` (**giữ** `data/about.ts`, `data/franchise.ts`)
- [ ] Click lại cả 10 URL

## Bước 8 — Auth `[ ]`
- [ ] `lib/auth/{password,session,dal}.ts`, `lib/validations/auth.ts`, `lib/actions/types.ts`
- [ ] `proxy.ts` (+ header `X-Robots-Tag`)
- [ ] `app/admin/login/{page,LoginForm,actions}.tsx`
- [ ] `app/admin/(protected)/{layout,page}.tsx` (dashboard stub + `<Toaster/>` + metadata noindex)
- [ ] `next.config.ts`: `serverActions.allowedOrigins`
- [ ] Chạy hết checklist auth ở `07-thu-tu-va-kiem-tra.md`

## Bước 8.5 — DEPLOY NETLIFY LẦN ĐẦU `[ ]` ⚠️ LÀM TRƯỚC KHI BUILD TIẾP
- [ ] Set env `DATABASE_URL` + `AUTH_SECRET` scope **Builds + Functions**
- [ ] `netlify.toml`
- [ ] **Sửa 1 tin tức trong admin production → `/tin-tuc` phải đổi** ← xác nhận giả định caching
- [ ] Login production + login deploy preview đều OK
- [ ] `robots.txt` trên preview là `Disallow: /`

## Bước 9 — Admin shared blocks `[ ]`
- [ ] `npx shadcn add form table sonner alert-dialog dropdown-menu checkbox switch popover command skeleton`
- [ ] `components/admin/`: `AdminShell`, `AdminSidebar`, `DataTable`, `RowActions`, `DeleteConfirm`,
      `StatusBadge`, `FormShell`, `SubmitButton`, 5 field wrapper, `SlugField`, `ProvinceCombobox`
- [ ] `/admin/tai-khoan` (đổi mật khẩu) — form nhỏ nhất, validate cả pattern

## Bước 10 — Upload ảnh `[ ]`
- [ ] `lib/storage/{types,index,blobs,local-fs,limits}.ts`
- [ ] `app/api/admin/upload/route.ts`
- [ ] `app/api/media/[...key]/route.ts`
- [ ] `components/admin/ImageField.tsx`
- [ ] Checklist `04b-upload-anh.md`

## Bước 11 — CRUD từng entity `[ ]` (1 entity/commit)
- [ ] news categories
- [ ] product categories
- [ ] faq categories
- [ ] faqs
- [ ] stores
- [ ] products
- [ ] news
- [ ] Sau **mỗi** entity: sửa 1 record → kiểm trang public đã cập nhật

## Bước 12 — Form khách & màn hình liên hệ `[ ]`
- [ ] `public/__forms.html`
- [ ] `lib/validations/lead.ts` (chuyển 3 schema từ form component vào)
- [ ] `lib/leads/{netlify-fields,submit}.ts`, `hooks/useLeadSubmit.ts`
- [ ] `app/api/leads/route.ts`
- [ ] Refactor `ContactForm`, `QuoteForm` (sửa bug `values:`→`defaultValues:`), `ConsultationForm`
- [ ] `FranchiseForm.tsx` mới + `FRANCHISE_BUDGET_BANDS` trong `data/franchise.ts`
- [ ] `/admin/lien-he` list + detail
- [ ] Netlify dashboard: enable form detection → deploy → cấu hình email từng form

## Bước 13 — Q&A `[ ]`
- [ ] `app/(public)/hoi-dap/page.tsx` (Accordion nhóm theo `faq_categories`)
- [ ] Block FAQ trên `/nhuong-quyen` (dùng `show_on_franchise`, **không** JSON-LD)

## Bước 14 — SEO `[ ]`
- [ ] `config/brand.ts` thêm `url`; `lib/seo.ts`
- [ ] Root layout metadata + `viewport.themeColor`
- [ ] `components/seo/JsonLd.tsx` + `lib/seo/schema.ts`
- [ ] `app/{robots,sitemap,manifest}.ts`
- [ ] `app/{not-found,error,global-error}.tsx`
- [ ] `buildMetadata` cho 8 route tĩnh + `/hoi-dap`
- [ ] `generateMetadata` 3 route dynamic
- [ ] `Breadcrumb.tsx` BreadcrumbList + `<ol>/<li>`
- [ ] Product / NewsArticle / store ItemList / FAQPage JSON-LD
- [ ] `app/opengraph-image.tsx` + `app/tin-tuc/[slug]/opengraph-image.tsx` + font `.ttf`
- [ ] Header dropdown a11y + heading audit
- [ ] Verify sau deploy (Rich Results, FB Debugger, Search Console)

---

## Đang block / cần người dùng cung cấp

- [ ] **Hex màu chính xác** của Oolong Gia Gia — hiện là ước lượng từ ảnh menu/biển hiệu
- [ ] **Cách xử lý giá 2 size L/XL** (gap #17) — chặn Bước 2
- [ ] **Neon connection string** — cần tạo project trên neon.tech
- [ ] **Logo + mascot** (giọt trà cyan) → `app/icon.png`, `app/apple-icon.png`, icon 192/512 cho
      manifest, `Organization.logo`, `BRAND.logo.mascot`
- [ ] **Ảnh thật** cho sản phẩm/tin tức/cửa hàng (hiện toàn placeholder CSS)
- [ ] **Domain thật** → `BRAND.url`
- [ ] **Social links thật** → `BRAND.social` (hiện toàn `"#"` → phải filter khỏi JSON-LD `sameAs`)
- [ ] **Hotline + email + địa chỉ thật** (ảnh có thấy `0889 383 288`, `0967 643 143`, `0854 889 989`
      — cần xác nhận số nào là hotline chính)
- [ ] **Email nhận thông báo form** (marketing + franchise, có thể khác nhau)
- [ ] **Font `assets/BeVietnamPro-ExtraBold.ttf`** cho OG image — "Oolong Gia Gia" là ASCII nên chưa
      gấp, nhưng cần nếu tagline có dấu
- [ ] Xác nhận có xoá `pnpm-lock.yaml` + `pnpm-workspace.yaml` hay không (**hiện vẫn còn nguyên**)

## Nợ kỹ thuật đã có sẵn — hook sẽ chặn khi sửa các file này

Chạy hook lên toàn bộ source hiện có: **5 file vi phạm, 0 false positive.** Đều là vi phạm thật và
đều đã nằm trong plan, nhưng ghi ra đây để không bất ngờ khi hook chặn lần đầu sửa chúng:

| File | Vi phạm | Dọn ở bước |
|---|---|---|
| `app/ve-chung-toi/page.tsx` | 2 chỗ hard-code "Demo Tea" (dòng 72, 84) | Bước 0 (rebrand) |
| `components/home/FeatureCarousel.tsx` | 1 chỗ hard-code "Demo Tea" (dòng 25) | Bước 0 (rebrand) |
| `contact-modals/ContactForm.tsx` | `console.log` payload (PII) + `z.string().email()` | Bước 12 |
| `contact-modals/QuoteForm.tsx` | `console.log` payload + `z.string().email()` + bug `values:` | Bước 12 |
| `contact-modals/ConsultationForm.tsx` | `console.log` payload | Bước 12 |

3 form đang `console.log` **cả payload** (tên/điện thoại/email khách) — đúng thứ quy tắc #8 cấm.
Hiện chưa có hại vì chưa có khách thật, nhưng phải xoá khi wire `/api/leads`.

## Ghi chú phát sinh trong lúc làm

> Ghi lại ở đây mọi thứ lệch với plan, để lần sau không phải điều tra lại.
> Nếu quyết định lệch khỏi plan → **sửa file plan tương ứng**, đừng chỉ ghi ở đây.

(chưa có)
