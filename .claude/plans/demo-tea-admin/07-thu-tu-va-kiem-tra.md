# 07 — Thứ tự thực thi & Kiểm tra

## Nguyên tắc: build phải xanh ở MỌI bước

Không bước nào để repo ở trạng thái không build được. Mỗi bước là 1 commit (hoặc vài commit) độc lập.

| # | Bước | Trạng thái sau bước |
|---|---|---|
| 1 | Deps + `drizzle.config.ts` + `.env`/`.env.example` + npm scripts | Chưa ai import DB — build xanh |
| 2 | `lib/db/schema.ts` + `lib/db/index.ts` → `db:generate` + `db:migrate` lên Neon | Chưa page nào dùng |
| 3 | `scripts/seed-data/*` + `scripts/seed.ts` + `scripts/seed-admin.ts` → seed + verify `db:studio` | DB đã có dữ liệu + 1 admin |
| 4 | `lib/{cache-tags,cache,content,slugify}.ts`, `lib/db/{helpers,slug}.ts`, `lib/queries/*` | Chưa page nào import — test được bằng `scripts/check.ts` tạm |
| 5 | **Tách route group `(public)`** — commit riêng | ⚠️ Bước rủi ro cao nhất. Click hết 10 URL |
| 6 | Sửa `Header`/`HeaderClient`, `ScrollShowcase`, `NewsCard` — **vẫn dùng `data/*.ts`** | Build xanh, UI không đổi 1 pixel |
| 7 | Chuyển page sang `lib/queries`; xoá `data/{products,news,stores}.ts` **cuối cùng** | ⚠️ Từ đây `next build` **cần** `DATABASE_URL` |
| 8 | Auth: `lib/auth/*`, `proxy.ts`, `/admin/login`, dashboard stub, `serverActions.allowedOrigins` | Login được, `/admin` được bảo vệ |
| 9 | shadcn add + `components/admin/*` + `/admin/tai-khoan` | Form nhỏ nhất, validate cả pattern schema→action→toast |
| 10 | `lib/storage/*` + `/api/admin/upload` + `/api/media/[...key]` + `ImageField` | Làm **trước** CRUD entity đầu tiên vì mọi form entity đều dùng |
| 11 | CRUD từng entity (kèm `ImageField` + soft delete), **1 entity/commit, 7 entity** | news-cat → product-cat → faq-cat → faqs → stores → **khuyến mãi** → **products+variants** (phức tạp nhất) → news |
| 12 | `/api/leads` + `public/__forms.html` + refactor 4 form + `FranchiseForm` + `/admin/lien-he` | Lead được lưu |
| 13 | `/hoi-dap` + block FAQ trên `/nhuong-quyen` | |
| 13.5 | `/khuyen-mai` + `/khuyen-mai/[slug]` + `PromotionStrip` trang chủ + badge trên card/detail sản phẩm | |
| 14 | SEO (12 bước con — xem `06-seo.md`) | |
| 15 | Go-live — xem `09-go-live.md` | Site chạy trên domain thật |

**Deploy Netlify sớm, ngay sau bước 8** (không đợi làm xong hết). Xem "Verify sau deploy đầu tiên" bên
dưới — có 1 giả định về caching cần xác nhận **trước khi** build tiếp 6 màn CRUD dựa trên nó.

## Verify — Local

```bash
npm run db:migrate && npm run db:seed && npm run db:seed:admin
npm run dev
npm run build              # phải pass — generateStaticParams query DB lúc build
npx tsc --noEmit
npm run lint
```

### Auth (`03-auth.md`)
- [ ] `/admin` chưa login → redirect `/admin/login?next=/admin`
- [ ] Sai mật khẩu 5 lần → khoá 15 phút; lần 6 nhập **đúng** vẫn bị chặn
- [ ] Login từ `/admin/tin-tuc` → sau login về đúng `/admin/tin-tuc`
- [ ] `?next=//evil.com` và `?next=https://evil.com` → về `/admin`, không redirect ra ngoài
- [ ] Đã login vào `/admin/login` → redirect `/admin`
- [ ] Đổi mật khẩu → session hiện tại sống; cookie cũ đã lưu (curl) bị từ chối
- [ ] Logout → back button không vào lại được
- [ ] `curl -X POST` trực tiếp 1 Server Action admin khi chưa login → bị `requireAdmin()` chặn
- [ ] `curl -I /admin` → có `X-Robots-Tag: noindex`

### CRUD & cache (`01`, `04`)
- [ ] **Sửa 1 tiêu đề tin tức trong admin → reload `/tin-tuc` VÀ `/` thấy đổi ngay.**
      Đây là test `revalidateTag` + `revalidatePath` — **bug số 1 dễ xảy ra của cả dự án**
- [ ] Tương tự cho: sản phẩm (`/`, `/san-pham`, `/san-pham/[slug]`, category page), cửa hàng, FAQ
- [ ] Đổi tên 1 **danh mục** → Header dropdown và Footer đổi trên **mọi** trang (test
      `revalidatePath("/", "layout")`)
- [ ] Xoá danh mục đang có bài → message tiếng Việt rõ ràng, **không** phải lỗi Postgres thô
- [ ] Tạo bài "Trà đào mùa hè" rồi "Tra dao mua he" → slug thứ 2 thành `tra-dao-mua-he-2`, không lỗi unique
- [ ] Tạo bài với title chỉ có emoji/dấu câu → có slug fallback, không crash
- [ ] Set `published: false` 1 bài → mất khỏi `/tin-tuc` nhưng còn trong list admin
- [ ] Set `published_at` ngày tương lai → chưa hiện trên public

### Soft delete (`01`)
- [ ] Xoá 1 sản phẩm → mất khỏi `/san-pham` và list admin, nhưng row còn trong `db:studio` với `deleted_at`
- [ ] Tạo lại sản phẩm cùng tên → ra slug `-2` (slug cũ vẫn chiếm chỗ — **đúng như thiết kế**)

### Sản phẩm nhiều giá / variant (`01` mục 2.1, `04`)
- [ ] Sản phẩm 1 giá (không size) → card hiện `18.000đ`, không hiện nhãn size
- [ ] Sản phẩm 2 giá (L/XL) → card hiện `26.000 – 32.000đ`; detail hiện bảng đủ 2 size
- [ ] Xoá 1 variant trong form admin, còn lại 1 variant → lưu được, card đổi từ khoảng giá về 1 giá
- [ ] Xoá **hết** variant (còn 0) → form chặn lưu, message `Cần ít nhất 1 mức giá`
- [ ] 2 variant cùng `sizeLabel` → form chặn lưu, message `Size bị trùng`
- [ ] Xoá product có variant → variant con bị xoá theo (test `onDelete: "cascade"` — **ngoại lệ đã biết**,
      không phải bug)
- [ ] Sửa giá 1 size → reload trang public thấy giá mới ngay (`revalidateProducts()`)

### Khuyến mãi (`01` mục 2.2, `04`)
- [ ] Tạo khuyến mãi `show_on_home = true` → hiện ở `PromotionStrip` trang chủ
- [ ] Tạo khuyến mãi `show_on_products = true` → badge hiện trên `ProductCard` + product detail
- [ ] `endsAt` = ngày hôm qua → khuyến mãi **không** hiện public (dù `published = true`), **còn** hiện
      trong list admin với trạng thái `Đã kết thúc`
- [ ] `startsAt` = ngày mai → chưa hiện public, list admin hiện `Chưa bắt đầu`
- [ ] Không nhập `startsAt`/`endsAt` → hiện vĩnh viễn (không giới hạn thời gian)
- [ ] Sửa 1 khuyến mãi → kiểm **cả 3 nơi** đổi: trang chủ, `/khuyen-mai`, badge sản phẩm (test
      `revalidatePromotions()` — hàm revalidate lan rộng nhất)
- [ ] `endsAt` < `startsAt` → form chặn lưu, message `Ngày kết thúc phải sau ngày bắt đầu`

### Upload ảnh (`04b`)
- [ ] `npm run dev` (**không** `netlify dev`) → upload chạy qua adapter filesystem, **không throw**
- [ ] Chọn file > 4MB (4.194.305 byte) → báo lỗi tiếng Việt phía client, **không** gửi request
- [ ] Chọn `.svg` / `.pdf` → bị chặn (415)
- [ ] `curl -X POST /api/admin/upload` chưa login → bị chặn
- [ ] Ảnh hiện trên trang public qua `next/image`, **không** cần thêm `images.remotePatterns`
- [ ] `curl -I /api/media/<key>` → `Cache-Control: ...immutable` + `Content-Type` đúng
- [ ] Grep: **không** có `getStore()` nào ở module scope

### Form khách (`05`)
- [ ] Submit ở dev → có row trong `contact_submissions`, `netlify_synced=false`, **không** có 404
      `/__forms.html` trong console
- [ ] Submit lại cùng form (không reload) → **không** tạo row thứ 2
- [ ] Điền honeypot bằng devtools → trả 200 nhưng **không** có row
- [ ] Submit trong <3s → 429
- [ ] Submit 6 lần trong 10 phút → lần 6 bị 429
- [ ] Đổi `DATABASE_URL` sai → form hiện error state, **không** hiện panel thành công
- [ ] Grep: **không** `<form>` React nào có `data-netlify`/`netlify-honeypot`

### SEO (`06`)
- [ ] `/sitemap.xml` có đủ route tĩnh + product + category + news + `/khuyen-mai` + promotion slug
      (chỉ khuyến mãi `active`), **không** có URL query-string
- [ ] `/robots.txt` disallow `/admin`, `/api/leads`, `/api/admin`, `/__forms.html` + có dòng sitemap.
      **KHÔNG** disallow `/api/` toàn bộ (phải cho crawl `/api/media/...` để ảnh lên Google Images)
- [ ] `curl -i https://<domain>/api/media/<key-anh-that>` không bị chặn bởi robots (kiểm bằng
      [Google Rich Results Test](https://search.google.com/test/rich-results) hoặc robots.txt tester)
- [ ] View source 1 product detail → có JSON-LD Product; **1 giá** → `Offer`; **≥2 giá (L/XL)** →
      `AggregateOffer` với `lowPrice`/`highPrice`, `priceCurrency: "VND"`
- [ ] View source 1 news detail → có NewsArticle với `datePublished`
- [ ] `/hoi-dap` có FAQPage; `/nhuong-quyen` có Accordion FAQ **nhưng KHÔNG** có FAQPage
- [ ] `/khuyen-mai` có `ItemList` JSON-LD, mỗi khuyến mãi là 1 `Offer` — **không** `FAQPage` hay
      `SpecialAnnouncement` bịa đặt
- [ ] JSON-LD Organization **không** có `sameAs: ["#"]`
- [ ] Mọi page có `description` (view source `<meta name="description">`)
- [ ] Slug không tồn tại → trang 404 brand-styled, title "Không tìm thấy trang", `noindex`
- [ ] Tab keyboard tới dropdown "Sản phẩm" trong Header → submenu mở được, `Escape` đóng được

### Playwright MCP (đã có sẵn trong môi trường)
Chụp + kiểm luồng: `/admin/login` → dashboard → 1 màn CRUD; `/hoi-dap`; submit 1 form ở trang public.
Kiểm cả breakpoint mobile (site gốc nhiều user mobile).

## Verify — Sau deploy Netlify đầu tiên

> **Làm ngay sau bước 8, TRƯỚC khi build 6 màn CRUD còn lại.** Toàn bộ chiến lược caching ở Phase 1 dựa
> trên giả định "Netlify runtime có implement `cacheHandler`" — nếu sai thì phải biết sớm, không phải sau
> khi đã viết 6 màn hình dựa trên nó.

- [ ] **Sửa 1 tin tức trong admin trên production → reload `/tin-tuc` thấy đổi.** ✋ Nếu KHÔNG đổi:
      dừng lại, ISR/on-demand revalidation của Netlify không hoạt động như giả định → cần
      xem lại `01-db-schema.md` mục caching trước khi đi tiếp
- [ ] Env `DATABASE_URL` + `AUTH_SECRET` đã set scope **Builds + Functions** (không chỉ Functions —
      `generateStaticParams` chạy lúc build)
- [ ] Login admin trên production hoạt động (test `serverActions.allowedOrigins`)
- [ ] Login trên **deploy preview** cũng hoạt động (đây là chỗ `allowedOrigins` thường sai)
- [ ] Forms: bật form detection → deploy lại → 4 form hiện trong Netlify UI
- [ ] Submit thật → thấy trong submission list + **nhận được email** (sau khi cấu hình notification)
- [ ] Upload ảnh trên production → ảnh hiện qua `/api/media/...`
- [ ] `robots.txt` trên **deploy preview** phải là `Disallow: /` (test `SEO_INDEXABLE=false`)
- [ ] Rich Results Test cho 1 product / 1 article / 1 breadcrumb
- [ ] Facebook Sharing Debugger + LinkedIn Post Inspector cho `/` và 1 bài viết
      (test vấn đề `next/og` trên Netlify — xem `08` mục #15)
- [ ] `curl -I` route OG → `Content-Type: image/png`
- [ ] Submit sitemap lên Search Console

> Đây là deploy preview/staging đầu tiên để xác nhận giả định kỹ thuật. Khi toàn bộ 15 bước xong và
> sẵn sàng đưa site thật ra cho khách dùng (domain riêng, Neon production, Netlify Forms bật thật) →
> làm theo **`09-go-live.md`**, không lặp lại các bước ở trên.

## Checklist trước mỗi commit

- [ ] `npx tsc --noEmit` xanh
- [ ] `npm run lint` xanh
- [ ] Không có `any` mới
- [ ] Không có `console.log` còn sót (chỉ `console.error`/`console.warn` có chủ đích, **không log payload**)
- [ ] Không hard-code text thương hiệu (grep "Demo Tea" ngoài `config/brand.ts`)
- [ ] Nếu có mutation: đã gọi hàm `revalidate*()` tương ứng
- [ ] Nếu có Server Action mới: `requireAdmin()` là dòng đầu (nếu thuộc admin)
- [ ] Nếu thêm page: đã có `buildMetadata` + vào `sitemap.ts` nếu là trang public
- [ ] `PROGRESS.md` đã cập nhật
