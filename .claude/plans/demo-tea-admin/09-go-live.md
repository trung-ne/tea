# 09 — Hướng dẫn Go-live

Khác với `07-thu-tu-va-kiem-tra.md` (thứ tự **viết code**), file này là thứ tự **đưa site lên production
thật lần đầu** — từ tài khoản Neon trống + repo GitHub tới domain thật chạy được. Dùng khi đã xong toàn
bộ 14 bước implement và muốn launch.

## 0. Điều kiện tiên quyết (phải có trước khi bắt đầu)

- [ ] Toàn bộ 14 bước ở `07-thu-tu-va-kiem-tra.md` đã Pass ở local + deploy preview
- [ ] `PROGRESS.md` mục "Đang block / cần người dùng cung cấp" đã được điền hết — **đặc biệt**:
  - Hex màu chính xác của Oolong Gia Gia (không còn ước lượng từ ảnh)
  - Logo + mascot (file PNG/SVG)
  - Domain thật đã mua
  - Hotline/email/địa chỉ thật đã xác nhận (không phải placeholder)
  - Ảnh thật cho ≥1 sản phẩm/tin tức/cửa hàng (để không launch với 100% placeholder)
- [ ] Test case ở `docs/test/` cho các màn Auth, CRUD chính, Form khách đã Pass 100% case `High`

## 1. Hạ tầng — tạo trước, theo đúng thứ tự

### 1.1 Neon Postgres (production)
1. Tạo project mới trên [neon.tech](https://neon.tech) — **project riêng cho production**, không dùng
   chung với project dev/test (tránh seed data test lẫn với data thật).
2. Region: chọn gần người dùng chính (VN → Singapore `ap-southeast-1` nếu có, hoặc region gần nhất).
3. Lấy **pooled connection string** (không phải direct) — driver `@neondatabase/serverless` HTTP cần
   pooled endpoint.
4. Chạy migration lên project **production** này:
   ```bash
   DATABASE_URL="<connection string production>" npm run db:migrate
   ```
5. **Quyết định seed data production**: có 2 lựa chọn, phải chọn 1 trước khi seed:
   - **(a) Seed dữ liệu demo/mẫu** → dùng để launch nhanh, thay dần sau. Rủi ro: quên xoá data mẫu.
   - **(b) Nhập dữ liệu thật ngay từ đầu** qua `/admin` sau khi có tài khoản admin (khuyến nghị nếu đã
     có menu/ảnh thật — launch sạch, không có gì phải dọn).
   Ghi quyết định vào `PROGRESS.md`.
6. `npm run db:seed:admin` với `ADMIN_EMAIL`/`ADMIN_PASSWORD` **thật** (không phải giá trị dev) —
   chạy **local**, trỏ `DATABASE_URL` vào production, **không** đặt `ADMIN_PASSWORD` lên Netlify.

### 1.2 Netlify Blobs
Không cần setup riêng — tự động theo site khi deploy (xem `04b-upload-anh.md`). Không có việc phải làm
ở bước này, nhưng **nhắc**: ảnh upload trước khi gắn domain thật vẫn dùng được (Blobs không phụ thuộc domain).

### 1.3 Netlify — tạo site
1. Kết nối repo GitHub → Netlify (New site from Git).
2. Build command: `npm run build`. Publish directory: mặc định Next adapter tự set — **không** tự sửa.
3. **Không** thêm `[[plugins]] package = "@netlify/plugin-nextjs"` trong `netlify.toml` — Netlify tự
   cài/tự cập nhật adapter (đã ghi ở `05-form-netlify.md`).

## 2. Biến môi trường trên Netlify — thứ tự và scope chính xác

| Biến | Giá trị | Scope | Ghi chú |
|---|---|---|---|
| `DATABASE_URL` | connection string production ở bước 1.1 | **Builds + Functions** | Thiếu scope Builds → `generateStaticParams` fail lúc build |
| `AUTH_SECRET` | `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` — **secret MỚI cho production**, không copy từ local | Builds + Functions | |
| `NEXT_PUBLIC_SITE_URL` | **để trống** ở context production (canonical tự lấy `BRAND.url`) | — | Chỉ set ở deploy-preview context nếu cần |
| `NODE_VERSION` | `22` | build env (`netlify.toml`) | |
| `NEXT_PUBLIC_NETLIFY_FORMS_ENABLED` | `"true"` | build env (`netlify.toml`) | |
| `SEO_INDEXABLE` | `"true"` context production, `"false"` context preview/branch | `netlify.toml` per-context | |

⚠️ **Không set trên Netlify**: `ADMIN_EMAIL`, `ADMIN_PASSWORD` (chỉ dùng local cho seed), `NETLIFY_NEXT_VERIFY_FORMS`, `SITE_RECAPTCHA_KEY/SECRET`.

**Deploy lần đầu sau khi set đủ biến** — nếu thiếu `DATABASE_URL` build sẽ fail ngay ở
`generateStaticParams`, đây là kỳ vọng đúng (fail sớm tốt hơn deploy site không có dữ liệu).

## 3. Domain

1. Netlify site settings → Domain management → Add custom domain.
2. Trỏ DNS: `A`/`ALIAS` record về Netlify (hoặc `CNAME` nếu dùng subdomain) theo hướng dẫn Netlify hiện
   trên UI — **không đoán record**, làm theo đúng chỉ dẫn hiển thị lúc thêm domain.
3. Netlify tự cấp SSL (Let's Encrypt) — đợi vài phút tới ~1h cho DNS propagate + cấp cert.
4. Sau khi domain live: cập nhật `config/brand.ts` → `url` = domain thật (bỏ giá trị tạm).
   **Đây là thay đổi code** → phải deploy lại.
5. Cập nhật `next.config.ts` `serverActions.allowedOrigins` → thêm domain thật (đã có `*.netlify.app`
   cho deploy preview, xem `03-auth.md`).

## 4. Netlify Forms — bật đúng thứ tự

> Nhắc lại từ `05-form-netlify.md`: đây là việc **bấm trong dashboard**, không phải code.

1. **Sau khi đã deploy với domain/site ổn định**: Site configuration → Forms → **Enable form detection**.
2. **Deploy lại 1 lần nữa** (form chỉ được ghi nhận ở deploy *sau* khi bật detection).
3. Xác nhận 4 form xuất hiện trong Forms tab: `contact`, `quote`, `consultation`, `franchise`.
4. Site configuration → Notifications → Form submission notifications → Add → Email, làm **từng form**:
   - `contact`, `quote`, `consultation` → inbox marketing/CSKH
   - `franchise` → inbox nhượng quyền (có thể khác người nhận)
5. Test thật: submit 1 form từ site production → xác nhận nhận được email trong vài phút.

## 5. Google Search Console + Analytics *(không có trong code, làm ở dashboard ngoài)*

1. [Google Search Console](https://search.google.com/search-console) → Add property → domain thật.
2. Verify bằng 1 trong 2 cách:
   - DNS TXT record (nếu quản lý được DNS)
   - Hoặc dán token vào `verification.google` trong `app/layout.tsx` metadata (đã có chỗ trống, xem
     `06-seo.md`) → deploy → verify
3. Submit sitemap: `https://<domain>/sitemap.xml`.
4. *(Tuỳ chọn)* Google Analytics / Search Console Insights — **không** có trong scope code hiện tại,
   nếu người dùng muốn thêm GA4 thì đó là 1 DD riêng (thêm script + cân nhắc cookie consent).

## 6. Verify sau go-live — chạy đủ, không bỏ bước

Đây là bản mở rộng của "Verify sau deploy Netlify" ở `07-thu-tu-va-kiem-tra.md`, áp dụng cho domain
thật:

### Chức năng
- [ ] `/admin` login bằng tài khoản admin thật → vào được
- [ ] Sửa 1 tin tức → `/tin-tuc` cập nhật ngay *(ISR thật trên domain thật)*
- [ ] Submit thử cả 4 form → có trong `contact_submissions` **và** nhận được email
- [ ] Upload 1 ảnh qua admin → hiện đúng trên trang public
- [ ] Đổi mật khẩu admin → login lại bằng mật khẩu mới

### SEO / hạ tầng
- [ ] `curl -I https://<domain>` → SSL hợp lệ, không redirect loop
- [ ] `https://<domain>/robots.txt` → đúng nội dung production (allow, không phải disallow toàn bộ)
- [ ] `https://<domain>/sitemap.xml` → có đủ URL, không có URL query-string
- [ ] Rich Results Test cho 1 product / 1 article / 1 breadcrumb — chạy trên URL **production thật**
- [ ] Facebook Sharing Debugger + LinkedIn Post Inspector cho `/` và 1 bài viết trên domain thật
- [ ] `curl -I` route OG image → `Content-Type: image/png`
- [ ] Lighthouse (mobile) cho `/` — ghi lại điểm số làm baseline, không cần đạt ngưỡng cụ thể lần đầu

### Bảo mật
- [ ] `curl -I https://<domain>/admin` → có `X-Robots-Tag: noindex`
- [ ] Thử truy cập `/admin/*` khi chưa login từ **browser thường** (không chỉ curl) → redirect login
- [ ] Deploy preview (`*.netlify.app`) → `robots.txt` phải là `Disallow: /`

### Dữ liệu
- [ ] `npm run db:studio` trỏ production → xác nhận đúng dữ liệu launch (demo hoặc thật, theo quyết định 1.1.5)
- [ ] Không còn record nào có `title`/`name` chứa "Demo Tea" hoặc placeholder rõ ràng

## 7. Sau go-live — vận hành

- [ ] Backup: Neon tự có point-in-time restore trên plan trả phí — kiểm gói đang dùng có bao lâu retention
- [ ] Lịch kiểm tra định kỳ: quota Netlify Forms (100/tháng free) — nếu gần chạm, cân nhắc nâng plan
- [ ] `PROGRESS.md` → đánh dấu đã go-live, ghi ngày
- [ ] Thông báo cho người quản trị nội dung: link `/admin`, cách đổi mật khẩu, cách thêm sản phẩm/tin tức

## 8. Rollback nếu go-live có vấn đề nghiêm trọng

| Vấn đề | Cách xử lý |
|---|---|
| Deploy mới lỗi | Netlify → Deploys → chọn deploy cũ → "Publish deploy" (rollback tức thì, không cần revert code) |
| Migration DB sai | Xem `01-db-schema.md` mục Migration — có kế hoạch backup trước khi migrate production |
| Domain trỏ sai | Sửa DNS record, hoặc tạm trỏ về `*.netlify.app` trong lúc chờ propagate |
| Leak `AUTH_SECRET`/`DATABASE_URL` | Đổi ngay trên Neon (reset password) + Netlify (tạo secret mới) + redeploy |

## Rủi ro go-live riêng — không trùng `08-rui-ro-va-follow-up.md`

1. **Seed data quyết định ở bước 1.1.5 mà quên** → launch với data demo lẫn data thật, khó dọn sau.
   Quyết định này phải chốt **trước** khi seed, không phải sau.
2. **`AUTH_SECRET` production giống local** → nếu local secret từng lộ (commit nhầm, chia sẻ...) thì
   production cũng bị ảnh hưởng. Luôn tạo secret mới cho production.
3. **Quên bước 4.2** (deploy lại sau khi bật form detection) → tưởng form đã hoạt động nhưng Netlify
   chưa ghi nhận field nào — submit đầu tiên có thể bị mất field hoặc không tính.
4. **Domain propagate chưa xong mà đã tắt `*.netlify.app`** → mất quyền truy cập tạm thời. Giữ cả 2
   URL hoạt động song song cho tới khi domain thật ổn định ≥24h.
