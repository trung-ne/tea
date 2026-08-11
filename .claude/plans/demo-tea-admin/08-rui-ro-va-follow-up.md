# 08 — Rủi ro, gotcha & follow-up

## Phần A — Rủi ro & gotcha khi triển khai

Đọc phần này khi gặp lỗi lạ. Phần lớn lỗi sẽ nằm trong danh sách này.

### Build & môi trường
1. **`next build` từ bước 7 trở đi CẦN `DATABASE_URL`** (`generateStaticParams` query DB). Phải set trong
   **build env** của Netlify, không chỉ functions env. CI/preview build fail cứng nếu thiếu.
   `lib/db/index.ts` throw message tiếng Việt trỏ `.env.example` → chẩn đoán 5 giây, không phải đọc stack trace.
2. **Neon free tier auto-suspend sau ~5 phút idle** → query đầu 300–900ms để cold-start compute. Build chạy
   nhiều query `generateStaticParams`/detail nên vài query đầu chậm. **Không phải lỗi correctness, không
   thêm retry logic**, chỉ cần biết khi thấy build "như bị treo".
3. **Hai lockfile.** `package-lock.json` (mới hơn) và `pnpm-lock.yaml` cùng tồn tại, `pnpm-workspace.yaml`
   còn pin `minimumReleaseAgeExclude`. Cài bằng **npm** nhất quán, nếu không 2 lockfile lệch và Netlify
   (auto-detect) có thể cài cây phụ thuộc khác local. Nên xoá `pnpm-lock.yaml` + `pnpm-workspace.yaml` —
   **hỏi người dùng trước**.

### Next 16 specifics
4. **`middleware.ts` là tên FILE SAI.** Next 16 đổi thành `proxy.ts` với export `proxy`. `middleware` vẫn
   chạy nhưng deprecated. Và **`proxy` chạy trên Node runtime, không config được** → `export const runtime
   = "edge"` trong `proxy.ts` là lỗi; mọi lời khuyên về "thư viện auth edge-safe" không áp dụng.
5. **`matcher` không được ăn cả static asset.** `matcher: ["/admin", "/admin/:path*", "/api/admin/:path*"]`
   đã scope đúng. Không có matcher thì (theo docs) proxy chạy cho **mọi** request kể cả `_next/static` →
   CSS admin bị 302 về login. `/admin/login` **phải** được miễn bên trong hàm, nếu không → vòng lặp redirect.
6. **`redirect()` / `notFound()` trong `try/catch` phá navigation âm thầm.** Chúng báo hiệu bằng cách
   throw → `catch` sẽ nuốt và trả lỗi giả trong khi thực ra đã lưu thành công. Luôn đặt **sau** block `try`.
7. **`revalidateTag` một mình KHÔNG đủ** cho route đã prerender lúc build → `lib/cache.ts` luôn cặp với
   `revalidatePath`. Với route dynamic dùng dạng `revalidatePath("/tin-tuc/[slug]", "page")` để invalidate
   **mọi** instance của segment (kể cả 404 đã cache của slug mới tạo) — **không** dùng dạng literal path.
8. **Nội dung mới trên route dynamic**: `dynamicParams` default `true` nên `/tin-tuc/slug-moi` render
   on-demand — nhưng nếu ai đó (hoặc bot) hit URL đó **trước** khi publish thì 404 có thể đã bị cache.
   `revalidateNews()` gọi `revalidatePath("/tin-tuc/[slug]", "page")` chính là để xử lý ca này.
9. **Category đổi phải `revalidatePath("/", "layout")`** — `Header`/`Footer` render danh mục trên mọi trang.

### Bảo mật
10. **Layout KHÔNG phải ranh giới bảo mật.** `app/admin/(protected)/layout.tsx` không đảm bảo chạy lại ở
    mọi client-side navigate trong cùng group, và Server Action có thể bị POST trực tiếp bất kể layout nào.
    → `requireAdmin()` ở đầu **mọi** action, không ngoại lệ. Hai lớp phòng thủ, không lớp nào đủ một mình.
11. **`contact_submissions` chứa PII** (tên/điện thoại/email/địa chỉ) → **không log payload ra console**,
    không đưa vào sitemap, `/admin` noindex 3 lớp (robots.txt + metadata + `X-Robots-Tag`).
12. **`sameSite: "lax"` + Server Action CSRF**: lớp bảo vệ thật là check Origin/Host của Next. Nếu
    `serverActions.allowedOrigins` không có `*.netlify.app` thì login trên deploy preview fail với lỗi mờ
    mịt trong khi production chạy bình thường.
13. **Khoá đăng nhập là vector DoS**: ai biết email admin có thể sai mật khẩu 5 lần liên tục để khoá 15
    phút/lần. Chấp nhận, đã ghi. Mitigate bằng Netlify edge rate limiting cho `/admin/login` nếu cần.
14. **bcrypt pure-JS cost 11 ≈ 150ms CPU function.** Ổn cho login; **không bao giờ** gọi
    `hashPassword`/`verifyPassword` trong loop hay trên hot path.

### Dữ liệu
15. **Slug tiếng Việt gần như chắc chắn trùng.** `slugify` bỏ hết dấu nên "Trà đào" và "Tra dao", hay
    "Trà sữa nướng" và "Trà sữa Nướng", collapse cùng slug → đâm unique constraint với lỗi Postgres thô.
    `uniqueSlug()` (`-2`, `-3`…) là **bắt buộc**, ở cả create và edit (edit loại trừ id hiện tại). Cũng
    guard slug rỗng (title chỉ emoji/dấu câu) → fallback.
16. **Soft delete làm unique slug phức tạp hơn 1 bậc**: 2 row cùng slug có thể cùng tồn tại nếu 1 đã
    `deleted_at`. Đã chọn **giữ đơn giản**: unique trên toàn bảng, slug của row đã xoá **chiếm chỗ vĩnh
    viễn** → tạo lại cùng tên ra `-2`. Muốn tái dùng slug đã xoá thì phải đổi sang partial index
    `WHERE deleted_at IS NULL` — **không làm trong lần này**, phức tạp hơn mức cần thiết.
17. **Xoá category có con** → FK `restrict` chặn. Pre-check bằng `count` để có message đẹp **và** giữ
    `catch` làm backstop cho race. **Không** đổi sang `cascade` — 1 click sai xoá 8 sản phẩm.
18. **Đổi slug làm chết URL cũ đã index.** `/tin-tuc/old-slug` đã prerender và có thể đã được index; sau
    khi rename thì 404. Mitigate hiện tại: `SlugField` cảnh báo trong UI. Fix đúng: bảng `redirects` +
    `next.config.ts redirects()` — follow-up.
19. **`Store.id` đổi `string` → `number`.** Chỉ dùng ở `key={store.id}` nhưng **grep lại trước khi commit**.
20. **Driver Neon HTTP không có `db.transaction()`** — chỉ `db.batch()`. Không mutation nào trong plan cần
    transaction; nếu sau này cần thì `db.batch()` hoặc đổi riêng path đó sang `drizzle-orm/neon-serverless`
    + WebSocket `Pool`. **Đừng ngầm giả định `transaction()` chạy được.**
21. **Mỗi query = 1 HTTP round-trip.** `unstable_cache` che chuyện này cho site public, nhưng **admin page
    không cache** → list page N+1 tốn N+1 round-trip. **Luôn JOIN trong list query.**

### Upload ảnh
22. **`getStore()` ở module scope sẽ throw `MissingBlobsEnvironmentError`** — env Blobs chỉ được populate
    *bên trong* request handler. Luôn gọi trong handler.
23. **`next dev` thuần không có `NETLIFY_BLOBS_CONTEXT` → throw.** Đó là lý do bắt buộc có adapter
    filesystem. Đừng "sửa" bằng cách bắt buộc dev phải chạy `netlify dev`.
24. **Cap upload 4MB, không phải 5MB.** Netlify function buffered payload 6MB, binary base64 thêm ~30%
    overhead → hiệu dụng ~4.5MB, `multipart/form-data` thêm nữa.
25. **Netlify Blobs `getStore` là site-wide** → deploy preview và production **dùng chung** store. Ảnh
    upload ở preview sẽ thấy ở production. Không phải bug nhưng dễ gây bối rối — ghi trong hướng dẫn cho
    admin. Muốn isolate thì tự namespace store name theo `process.env.CONTEXT`.
26. **Route serve ảnh phải là catch-all `[...key]`** vì key chứa `/` (`products/abc.webp`).
27. **Netlify Image CDN fetch route `/api/media/...` cho từng biến thể transform** → function gọi function.
    Bắt buộc set `Cache-Control: public, max-age=31536000, immutable` (an toàn vì key là content-hash).

### Netlify Forms
28. **React `<form>` có `data-netlify` → adapter FAIL BUILD.** Escape hatch là env
    `NETLIFY_NEXT_VERIFY_FORMS=false` nhưng **đừng set** — giữ safety check.
29. **Netlify chỉ nhận field name đã khai trong `public/__forms.html`.** Thêm field ở React mà quên file
    này → giá trị bị **âm thầm bỏ**, không có lỗi nào.
30. **Form detection phải bật trong UI RỒI deploy lại.** Bật mà không deploy lại thì không form nào xuất hiện.
31. **reCAPTCHA không dùng được** với pattern `__forms.html` (widget inject vào file hidden, không ai giải).
32. **Quota free 100 submission/tháng.** Vượt thì Netlify ngừng nhận; DB vẫn ghi, chỉ mất email.

### Route group
33. **Bước tách `(public)` có blast radius cao nhất.** Route group không đổi URL, nhưng: file sót lại trong
    `app/` → lỗi duplicate route lúc build (**ồn ào, dễ sửa**); file đặt sai độ sâu → **404 âm thầm, khó
    thấy**. Làm commit riêng và click hết 10 URL.
34. **`ScrollShowcase` gọi `getFeaturedProducts()` ở module scope trong file `"use client"`** — phải sửa
    **trước** bước đổi nguồn, nếu không build fail với lỗi trỏ vào `lib/db` thay vì trỏ vào nguyên nhân thật.
35. **Header split đổi đặc tính streaming**: `app/(public)/layout.tsx` sẽ `await` 2 query trước khi phát byte
    đầu. Cả 2 đều cached 1h nên bình thường là đọc cache — **đừng thêm query chưa cache vào layout, đừng
    `await` DAL auth ở đó.**

### SEO
36. **`/admin/*` phải bị loại khỏi `sitemap.ts` và `robots.ts`** và mọi page admin cần
    `metadata.robots = { index: false, follow: false }`. Dễ miss.
37. **`ImageResponse` không dùng được `next/font`** và font mặc định của next/og **không có dấu tiếng
    Việt** → phải commit file `.ttf` và `readFile`. Hiện chưa lộ vì `BRAND.name` là ASCII, **vỡ ngay khi
    rebrand sang tên tiếng Việt**.
38. **`next/og` trên Netlify chưa verify 100%** — có 1 báo cáo forum về OG route trả `Content-Type:
    text/html` cho scraper UA. Mitigate: giữ OG image hoàn toàn static (prerender lúc build) +
    `public/og-default.png` fallback. **Phải test bằng Facebook Sharing Debugger sau deploy.**
39. **`themeColor` thuộc `viewport`, không thuộc `metadata`** (từ Next 14+).
40. **`title.template` KHÔNG áp dụng cho `openGraph.title`** → `buildMetadata` phải tự thêm hậu tố brand.

---

## Phần B — Trạng thái 16 hạn chế đã trao đổi (đợt 1, trước khi có ảnh menu thật)

Toàn bộ hạn chế đã thảo luận trước khi chốt plan, để không mục nào bị rơi mất.
*(Đợt 2 — 14 mục #17–#30 phát sinh sau khi có ảnh menu thật — xem Phần B2 ngay dưới. Tổng hiện tại:
30 mục.)*

| # | Hạn chế | Trạng thái | Ghi chú |
|---|---|---|---|
| 1 | Không upload được ảnh, chỉ dán URL | ✅ **Giải quyết** | Phase 4b — storage adapter + Netlify Blobs + `ImageField` |
| 2 | Editor nội dung là `<textarea>` markdown thô | ⏳ Chấp nhận, follow-up | Nâng cấp Tiptap/MDX sau, **không cần migrate DB** (`content` vẫn `text`) |
| 3 | Netlify Forms free 100 submission/tháng | ⚠️ Chấp nhận | DB giữ đủ dữ liệu; Netlify chỉ là kênh email |
| 4 | Neon cold start ~300–900ms sau 5 phút idle | ⚠️ Chấp nhận | Ảnh hưởng chủ yếu khi vào `/admin` sau thời gian nghỉ |
| 5 | Chỉ 1 vai trò admin, không phân quyền | ⏳ Chấp nhận, follow-up | Thêm cột `role` + check trong action, không đổi schema lớn |
| 6 | Không audit log, xoá là mất hẳn | 🟡 **Giảm nhẹ** | Soft delete (Phase 1) — không phải audit log đầy đủ nhưng chặn được rủi ro chính |
| 7 | Không preview bản nháp trước khi publish | ⏳ Chấp nhận, follow-up | `draftMode()` của Next; `published` đã có trong schema |
| 8 | Khoá login là vector DoS | ⚠️ Chấp nhận | Xem Phần A #13 |
| 9 | Driver HTTP không có transaction | ✅ Đã xử lý | `db.batch()`; xem Phần A #20 |
| 10 | Timeout serverless, không background job/cron | ➖ Không áp dụng | Không có tác vụ nào cần chạy lâu ở quy mô này |
| 11 | 1 HTTP round-trip mỗi query | ✅ Đã xử lý bằng kỷ luật code | Luôn JOIN trong list query; xem Phần A #21 |
| 12 | `data/about.ts`/`data/franchise.ts` không CRUD được | ✅ Quyết định có chủ đích | Đã chốt với người dùng — brand copy ít đổi |
| 13 | Danh mục tin tức là query-string, không phải route thật | ⏳ Follow-up | **Khoảng trống SEO cấu trúc lớn nhất còn lại** |
| 14 | Không có tìm kiếm trên site | ➖ Không áp dụng | Không trong yêu cầu; JSON-LD cũng không khai `SearchAction` |
| 15 | `next/og` trên Netlify chưa verify 100% | 🟡 **Giảm nhẹ** | OG static + fallback PNG; xem Phần A #38 |
| 16 | Đổi slug chết URL cũ | ⏳ Follow-up | `SlugField` cảnh báo; bảng `redirects` là fix đúng |

**Tổng: 3 giải quyết hẳn + 1 quyết định có chủ đích, 2 giảm nhẹ, 2 không áp dụng, 8 chấp nhận/follow-up.**
Không mục nào bị bỏ quên — mỗi mục đều có lý do ghi rõ.

---

## Phần B2 — Hạn chế MỚI phát sinh sau khi có ảnh menu thật (Oolong Gia Gia)

Phát hiện khi đọc ảnh menu người dùng cung cấp. Mục #17 và #20 **đã được chốt** (không còn chặn) —
giữ nguyên số thứ tự để không phá vỡ tham chiếu ở các file khác.

| # | Hạn chế mới | Mức độ | Quyết định |
|---|---|---|---|
| 17 | **Menu thật có 3 dạng giá**: L+XL (2 giá), chỉ L (1 giá có nhãn), không size (1 giá, vd Cà Phê Đen/Topping). Không phải chỉ 2 size cố định như ước tính ban đầu. | ✅ **Đã chốt** | Bảng riêng **`product_variants`** (không phải 2 cột `price_l`/`price_xl`) — 2 cột sai mô hình ngay từ hôm nay vì có món không có size. Xem `01-db-schema.md` mục 2.1. `Product.price` bị xoá hẳn, thay bằng `priceFrom`/`priceTo` aggregate |
| 18 | **Menu song ngữ**: mỗi món có tên Việt + tên Anh ("Trà Sữa Gia Gia / Gia Gia Milk Tea"). | ✅ **Đã chốt** | `products.name_en` nullable. **Không** biến thành hệ thống i18n đầy đủ (site vẫn vi-only, xem #14) |
| 19 | **Topping tính giá "Extra"**, không phải giá độc lập; và có món đánh dấu "hot" 🔥 | ✅ **Đã chốt** | Topping vẫn là 1 `product_category` bình thường, giá "Extra" chính là `product_variants.price` của nó (không cần cột riêng). Thêm `products.is_hot boolean` cho badge |
| 20 | **Khuyến mãi "Mua 5 tặng 1"** xuất hiện trên menu + nhiều poster → là thông tin thương mại đang chạy, admin sẽ muốn sửa | ✅ **Đã chốt — đổi quyết định ban đầu** | Ban đầu định để static trong `data/about.ts`. **Đổi sang entity `promotions` có CRUD đầy đủ** + trang public `/khuyen-mai`, vì tần suất đổi cao hơn brand copy tĩnh. Xem `01-db-schema.md` mục 2.2 |
| 21 | **Cửa hàng có mã cơ sở** ("Cơ sở 26") và menu có QR/số điện thoại riêng từng cửa hàng | ✅ **Đã chốt** | `stores.code` nullable. Cột `phone` đã có |
| 22 | **Brand có mascot** (giọt trà cyan) xuất hiện ở gần như mọi ấn phẩm → là asset quan trọng, không chỉ logo | 🟢 Chờ asset | Cần thêm `logo.mascot` vào `BRAND`; cần file PNG/SVG từ người dùng. Đã ghi vào `PROGRESS.md` mục chờ |
| 23 | **Netlify Blobs không công bố quota free tier** | ⚠️ Chấp nhận | Không verify được; theo dõi khi dùng thật |
| 24 | **`netlify dev` dùng sandbox store riêng, không đọc được data production** | ⚠️ Chấp nhận | Đúng như thiết kế adapter: dev dùng filesystem, không kỳ vọng thấy ảnh production |
| 25 | **Ảnh upload ở deploy preview ghi chung store với production** (`getStore` là site-wide) | ⚠️ Chấp nhận | Đã ghi ở Phần A #25 |
| 26 | **Mỗi request ảnh = 1 function invocation** (Blobs không có public URL) | 🟡 Giảm nhẹ | Content-hash key + `Cache-Control: immutable` + Netlify Image CDN cache. Đã xử lý ở `04b` |
| 27 | **`product_variants` không soft delete, `onDelete: "cascade"`** — ngoại lệ duy nhất với rule "không bao giờ cascade" | ✅ Ngoại lệ có chủ đích | Variant là phần thân của product, không tồn tại độc lập, không được tham chiếu từ đâu → xoá product mà để variant mồ côi mới là sai. Khác hoàn toàn category→products (con có đời sống riêng). Xem `01-db-schema.md` mục 2.1 |
| 28 | **`promotions` phụ thuộc `CURRENT_DATE`** để tính "đang chạy" → tự hết hạn mà không ai bấm gì, nhưng cache 1h có thể hiển thị trễ | 🟡 Giảm nhẹ | Chấp nhận độ trễ tối đa 1h (`revalidate: 3600`, giống mọi query khác); admin sửa thủ công thì `revalidatePromotions()` làm mới ngay. Xem `04-admin-crud.md` |
| 29 | **`revalidatePromotions()` là hàm revalidate lan rộng nhất** — phải làm mới cả trang chủ, `/khuyen-mai`, và 3 route sản phẩm (badge hiện trên card + detail) | ⚠️ Cần cẩn thận khi code | Dễ quên 1 trong 6 `revalidatePath` nếu copy-paste từ hàm khác. Xem `01-db-schema.md` |
| 30 | **Mảng `variants` không đi qua `Object.fromEntries(formData)`** khi submit form sản phẩm | ✅ Đã chốt | Submit dạng JSON string trong 1 field ẩn, server `JSON.parse` trước `safeParse`. Xem `04-admin-crud.md` |

**#17 và #20 đổi quyết định gốc so với lúc lên plan ban đầu** — không phải bug, mà là plan được cập
nhật khi có thông tin thật (ảnh menu) chính xác hơn giả định ban đầu. Ghi lại rõ để không ai hỏi lại
"sao lúc đầu nói để static mà giờ lại có CRUD".

---

## Phần C — Đã cân nhắc và quyết định KHÔNG làm

Đọc phần này trước khi đề xuất lại bất cứ mục nào dưới đây.

### Tách backend riêng (Nest/Express + Next chỉ gọi API) — **KHÔNG**

Đã phân tích 16 hạn chế ở Phần B: **BE riêng chỉ giải quyết được #9, #10, #11** — và cả 3 đều có cách xử
lý rẻ hơn nhiều mà không cần service thứ 2 (`db.batch()` / đổi driver WebSocket / JOIN cẩn thận). 11/16
hạn chế là do phạm vi hoặc free tier, **không liên quan tới việc code nằm ở đâu**. Cụ thể, BE riêng
**không** giải quyết: upload ảnh (vẫn cần object storage), editor (vấn đề frontend), quota form, cold
start DB, phân quyền, audit log, preview draft, DoS login, route danh mục, search, OG image, redirect slug.

Cái phải trả thêm:
- Thêm 1 service phải deploy/monitor/vá lỗi/trả tiền (~$5–20/tháng)
- **CORS + auth cross-origin** — cookie httpOnly không tự qua cross-origin → phải làm lại toàn bộ auth
- **Mất RSC query trực tiếp** → mọi trang public phải `fetch` qua network (+1 hop, thêm 1 điểm lỗi: BE
  down = web chết)
- **ISR phải làm lại bằng webhook** — admin sửa → BE gọi ngược `/api/revalidate?secret=...` về Next.
  Thêm secret, thêm code, thêm chỗ hỏng âm thầm ("admin sửa rồi mà web không đổi")
- **Nhân đôi type/DTO** — mất suy type tự động từ `db.select()` tới JSX; phải tRPC/OpenAPI codegen hoặc viết tay
- Route + controller + service + DTO × 7 entity thay vì 1 Server Action/entity
- 2 lần deploy, và lỗi có thể ở FE / ở BE / ở giữa (network/CORS) → khó định vị hơn

**Chỉ đáng tách khi xuất hiện lý do cụ thể**: có client thứ 2 (app mobile/POS/đối tác), có background job
dài (>10–26s), cần WebSocket/realtime, hoặc team lớn cần release BE/FE độc lập. Quy mô hiện tại (1 admin,
~30 sản phẩm, 6 bài viết, 10 cửa hàng, 1 client web) **không rơi vào case nào**.

Quy tắc chung: **tách BE khi lý do đã tồn tại, không tách trước khi nó tồn tại.**

### Các mục khác

| Đề xuất | Vì sao không làm bây giờ |
|---|---|
| Editor WYSIWYG (Tiptap/MDX) | `<Textarea>` markdown đủ cho khối lượng hiện tại; nâng cấp sau không cần migrate DB |
| Phân quyền nhiều role | Chỉ 1 admin theo yêu cầu; thêm cột `role` + check trong action sau được |
| Audit log đầy đủ | Soft delete là lưới an toàn rẻ, đủ cho rủi ro chính (xoá nhầm); log "ai sửa gì lúc nào" là 1 bảng + nhiều điểm ghi |
| Preview bản nháp | `draftMode()` có sẵn, thêm sau không đổi schema |
| Route thật cho danh mục tin tức | Là khoảng trống SEO lớn nhất còn lại nhưng không chặn ai dùng site |
| Bảng `redirects` cho slug đổi | Chưa có nội dung thật để đổi slug; `SlugField` đã cảnh báo |
| Cloudinary/UploadThing thay Blobs | Có resize/CDN transform tốt hơn nhưng thêm tài khoản + API key; Blobs đủ cho 1 ảnh/entity. **Đổi sau chỉ cần viết 1 adapter mới theo cùng interface** |
| Bật `cacheComponents` / `"use cache"` | Netlify chưa chắc có `cacheHandlers` (số nhiều) → `"use cache"` suy biến thành query mỗi request. Còn bật PPR cho cả 11 route + buộc refactor `<Suspense>` 4 page. Là 1 PR riêng khi Netlify công bố hỗ trợ |
| `@tanstack/react-table` cho admin | 6–30 dòng/entity → server-render + filter `searchParams` đơn giản hơn, 0 client JS |
| Đưa `data/about.ts`/`data/franchise.ts` vào DB | Đã chốt giữ static; `franchise_models` là bảng hiển nhiên tiếp theo nếu đổi ý |
| Trang riêng từng cửa hàng `/he-thong-cua-hang/[slug]` | Là nơi LocalBusiness markup thực sự có giá trị, nhưng cần lat/lng + giờ mở cửa trước (cột đã có sẵn, nullable) |
| Giỏ hàng / thanh toán | Site gốc không có — ngoài phạm vi, đã ghi trong `CLAUDE.md` |
