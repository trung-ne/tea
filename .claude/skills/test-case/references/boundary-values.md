# Giá trị biên & ngưỡng — Oolong Gia Gia

Bảng tra cứu để viết test case BVA. **Dùng bảng này, đừng tự nghĩ lại số.**

> **Nguồn chuẩn của mọi con số ở đây là**
> `.claude/plans/demo-tea-admin/01-db-schema.md` → mục **"Giới hạn độ dài & validate — bảng chuẩn"**
> (cộng thêm `03-auth.md`, `04b-upload-anh.md`, `05-form-netlify.md`, `06-seo.md` cho ngưỡng hệ thống).
>
> File này **chỉ diễn giải** các số đó thành giá trị test (`↓ / = / ↑`). Nếu thấy lệch với plan →
> **plan đúng**, sửa file này. Nếu code đổi ngưỡng → sửa **cả plan lẫn file này** trong cùng commit.

Ký hiệu: `↓` = biên-1 (phải FAIL) · `=` = đúng biên (phải PASS) · `↑` = biên+1 (phải FAIL)

---

## 1. Auth — `03-auth.md`

| Đối tượng | Ngưỡng | ↓ (fail) | = (pass) | ↑ (fail) | Message kỳ vọng |
|---|---|---|---|---|---|
| `newPassword` độ dài | min 10 | 9 ký tự | 10 ký tự | — | `Mật khẩu mới cần tối thiểu 10 ký tự` |
| `confirmPassword` | phải khớp | lệch 1 ký tự | khớp hoàn toàn | — | `Mật khẩu xác nhận không khớp` |
| `email` | zod `z.email()` | `a@`, `a@b`, `@b.com`, ` a@b.com` | `admin@oolonggiagia.vn` | — | `Email không hợp lệ` |
| `password` khi login | min 1 | rỗng | 1 ký tự | — | `Vui lòng nhập mật khẩu` |
| `AUTH_SECRET` | min 32 ký tự | 31 | 32 | — | throw `AUTH_SECRET phải có ít nhất 32 ký tự` |

### Lockout — test theo **số lần**, không theo thời gian
| Lần sai thứ | Kỳ vọng |
|---|---|
| 1–4 | `Email hoặc mật khẩu không đúng.` · `failed_login_count` = 1…4 · `locked_until` = NULL |
| **5** | `Email hoặc mật khẩu không đúng.` · `failed_login_count` = 5 · `locked_until` = now + 15 phút |
| **6 (nhập ĐÚNG mật khẩu)** | **Vẫn bị chặn** — thông báo bị khoá. Đây là case dễ bỏ sót nhất |
| Sau khi login thành công | `failed_login_count` reset **0** · `locked_until` NULL · `last_login_at` cập nhật |

| Ngưỡng khác | Giá trị | Cách test |
|---|---|---|
| Thời gian khoá | 15 phút | Sửa `locked_until` trong DB về quá khứ → login lại được |
| Session `maxAge` | 12h (43200s) | Sửa `exp` trong cookie / đợi hết hạn → redirect login |
| bcrypt cost | 11 (~150ms) | Không test giá trị; test **không** gọi trong loop |
| Timing attack | luôn 1 lần bcrypt | Email **không tồn tại** và email tồn tại + sai pass → thời gian phản hồi tương đương |

### `safeNext()` — open redirect
| Input `?next=` | Kỳ vọng |
|---|---|
| `/admin/tin-tuc` | → `/admin/tin-tuc` |
| `/admin/login` | → `/admin` *(không loop)* |
| `//evil.com` | → `/admin` |
| `https://evil.com` | → `/admin` |
| `/lien-he` *(không bắt đầu `/admin`)* | → `/admin` |
| rỗng / không có | → `/admin` |

---

## 2. Form khách (lead) — `05-form-netlify.md`

| Field | Ngưỡng | ↓ (fail) | = (pass) | ↑ (fail) | Message |
|---|---|---|---|---|---|
| `name` | 2–120 | 1 ký tự | 2 và 120 | 121 | `Vui lòng nhập họ tên` |
| `phone` | 9–20 | 8 | 9 và 20 | 21 | `Số điện thoại không hợp lệ` |
| `phone` ký tự | `^[0-9+()\s.-]+$` | `091abc4567` | `+84 (91) 234.56-78` | — | `Số điện thoại không hợp lệ` |
| `email` | optional-or-empty | `abc` | `""` (rỗng) và `a@b.vn` | — | `Email không hợp lệ` |
| `note` / `address` | max 1000 | — | 1000 | 1001 | — |
| `productName` (quote) | 2–200 | 1 | 2 và 200 | 201 | `Vui lòng nhập tên sản phẩm/dịch vụ` |
| `province` (franchise) | 2–100 | 1 | 2 và 100 | 101 | `Vui lòng nhập tỉnh/thành` |
| `sourcePage` | max 300 | — | 300 | 301 | *(bị reject 400, không hiện cho user)* |
| `submissionId` | UUID v4 | `"abc"` | UUID hợp lệ | — | 400 `Dữ liệu không hợp lệ.` |

### Chống bot / rate limit — số cụ thể
| Cơ chế | Ngưỡng | ↓ | = | ↑ | Kỳ vọng |
|---|---|---|---|---|---|
| Time-trap | 3000ms | submit ở 2999ms | 3000ms | 3001ms | <3000 → **429** `Vui lòng thử lại sau vài giây.` |
| Rate limit IP | 5 lead / 10 phút | lần 5 | — | **lần 6** | lần 6 → **429** `Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau.` |
| Honeypot | `bot-field` phải rỗng | — | `""` | có nội dung | trả **200** nhưng **KHÔNG** có row *(drop âm thầm)* |
| Idempotency | `submission_id` unique | — | submit 2 lần cùng id | — | chỉ **1** row; lần 2 trả id cũ |

### Netlify Forms — ngưỡng nền tảng
| Ngưỡng | Giá trị | Ghi chú |
|---|---|---|
| Submission free tier | **100 / tháng** | Vượt → Netlify ngừng nhận; DB **vẫn** ghi |
| Request size | 8MB | |
| Timeout | 30s | |
| Field được nhận | **chỉ field khai trong `public/__forms.html`** | Field lạ bị bỏ **âm thầm** — phải có test regression |

---

## 3. Tin tức — `01-db-schema.md` + `04-admin-crud.md`

| Field | Ngưỡng | ↓ (fail) | = (pass) | ↑ (fail) | Message |
|---|---|---|---|---|---|
| `title` | 5–250 | 4 ký tự | 5 và 250 | 251 | `Tiêu đề tối thiểu 5 ký tự` |
| `slug` | ≤160, `^[a-z0-9-]*$` | `Trà-Sữa` (hoa + dấu) | `tra-sua` (160 ký tự) | 161 | `Slug chỉ gồm chữ thường, số và dấu gạch ngang` |
| `excerpt` | ≤500 | — | 500 | 501 | `Mô tả ngắn tối đa 500 ký tự` |
| `content` | ≥20 | 19 ký tự | 20 | — | `Nội dung tối thiểu 20 ký tự` |
| `publishedAt` | `^\d{4}-\d{2}-\d{2}$` | `30/07/2026`, `2026-7-5` | `2026-07-30` | — | `Ngày không hợp lệ (YYYY-MM-DD)` |
| `categoryId` | int > 0 | `0`, `-1`, `"abc"` | id tồn tại | id không tồn tại → FK error | `Vui lòng chọn danh mục` |
| `coverImageUrl` | URL hoặc rỗng | `abc` | `""` và URL hợp lệ | — | `URL ảnh không hợp lệ` |

### Ngày tháng — case đặc biệt
| Test data | Kỳ vọng |
|---|---|
| `publishedAt` = hôm nay | Hiện trên `/tin-tuc` |
| `publishedAt` = **hôm qua** | Hiện |
| `publishedAt` = **ngày mai** | **KHÔNG** hiện trên public *(filter `<= CURRENT_DATE`)*, **có** trong list admin |
| `2026-02-30` (ngày không tồn tại) | Postgres reject → message lỗi thân thiện |
| `2026-02-29` (2026 không nhuận) | reject |
| `2024-02-29` (nhuận, hợp lệ) | pass |

### Nội dung markdown → đoạn văn
| Input `content` | Kỳ vọng `content: string[]` |
|---|---|
| `"a\n\nb"` | `["a", "b"]` — 2 đoạn |
| `"a\nb"` (1 newline) | `["a\nb"]` — **1 đoạn** |
| `"a\n\n\n\nb"` | `["a", "b"]` — nhiều dòng trống vẫn 2 đoạn |
| `"  \n\n  "` (chỉ khoảng trắng) | `[]` |

---

## 4. Slug tiếng Việt — `04-admin-crud.md`

| Input | Slug kỳ vọng | Vì sao là case quan trọng |
|---|---|---|
| `Trà sữa nướng` | `tra-sua-nuong` | bỏ dấu cơ bản |
| `Trà đào cam sả` | `tra-dao-cam-sa` | **`đ` không phân rã bằng NFD** → phải replace tay |
| `ĐẶC BIỆT` | `dac-biet` | `Đ` hoa |
| `Trà đào` **rồi** `Tra dao` | `tra-dao` → **`tra-dao-2`** | trùng sau khi bỏ dấu — gần như chắc chắn xảy ra |
| `Trà sữa nướng` **rồi** `Trà sữa Nướng` | `tra-sua-nuong` → `tra-sua-nuong-2` | khác hoa/thường |
| `🎉🎉🎉` | fallback `bai-viet-<timestamp>` | slug rỗng → **không được crash** |
| `!!!...???` | fallback | chỉ dấu câu |
| `a` × 150 ký tự | cắt còn **100** ký tự, không kết thúc bằng `-` | `slice(0, 100)` |
| Xoá `tra-dao` (soft delete) → tạo lại `Trà đào` | **`tra-dao-2`** | slug đã xoá **vẫn chiếm chỗ** — đúng thiết kế |
| Tạo 50 record cùng tên | tới `-50`, sau đó xử lý sao? | biên trên của `uniqueSlug()` |

---

## 5. Upload ảnh — `04b-upload-anh.md`

| Ngưỡng | Giá trị byte | ↓ (pass) | = (pass) | ↑ (fail) |
|---|---|---|---|---|
| `MAX_UPLOAD_BYTES` | 4MB = **4.194.304** | 4.194.303 | 4.194.304 | **4.194.305** → 413 `Ảnh tối đa 4MB...` |

| Mime | Kỳ vọng |
|---|---|
| `image/jpeg`, `image/png`, `image/webp` | Pass |
| `image/svg+xml` | **415** *(SVG có thể chứa script)* |
| `image/gif` | **415** *(không trong allowlist)* |
| `application/pdf` | 415 |
| File `.png` nhưng nội dung thật là PDF | Ghi rõ trong DD là chỉ check `file.type` *(client-controlled)* → test và ghi nhận giới hạn này |
| File 0 byte | Ghi rõ hành vi trong DD |

| Ngưỡng nền tảng | Giá trị | Ghi chú |
|---|---|---|
| Netlify function payload (buffered) | 6MB | |
| Binary hiệu dụng sau base64 (+~30%) | **~4.5MB** | Lý do cap 4MB, **không** 5MB |
| Netlify Blobs: store name | ≤64 bytes | |
| Netlify Blobs: key | ≤600 bytes | |
| Netlify Blobs: object | ≤5GB | |
| Netlify Blobs: metadata | ≤**2KB** | Không nhồi dữ liệu lớn vào metadata |
| Blobs consistency | eventual, propagate ≤60s | Cần read-after-write → `{ consistency: "strong" }` |

---

## 6. Phân trang & giới hạn danh sách

| Nơi | Giá trị | Case biên |
|---|---|---|
| `PAGE_SIZE` sản phẩm | **8** | 0 item, 1 item, 8 item (1 trang), 9 item (2 trang), trang cuối lẻ |
| `?page=` | int ≥ 1 | `0`, `-1`, `abc`, `999` (vượt tổng trang), `1.5` |
| `getLatestNews()` | default **4** | có 0/3/4/5 bài |
| `getRelatedProducts()` | default **4** | category chỉ có 1 sản phẩm (chính nó) → trả 0 |
| `getRelatedNews()` | default **3** | chỉ có 1 bài trong DB |
| `getProvinces()` | distinct | 0 cửa hàng → filter rỗng, không crash |

---

## 7. Cache & hiệu năng

| Ngưỡng | Giá trị | Cách test |
|---|---|---|
| `unstable_cache` revalidate | **3600s** (1h) | Không đợi 1h — test bằng `revalidateTag` từ admin |
| Neon auto-suspend | ~5 phút idle | Đợi 5 phút → request đầu chậm 300–900ms *(không phải bug)* |
| Neon cold start | 300–900ms | Không đặt ngưỡng fail cho request đầu |
| Netlify sync function timeout | 60s (không cấu hình được) | |
| Round-trip / query | 1 (driver HTTP) | Đếm số query ở list page — phải JOIN, **không N+1** |
| TTFB (cache hit) đề xuất | < 800ms p95 | |

---

## 8. SEO — `06-seo.md`

| Ngưỡng | Giá trị | Case biên |
|---|---|---|
| JSON-LD `headline` (NewsArticle) | ≤**110** ký tự | title 109/110/111 → phải truncate ở 110 |
| OG image | **1200 × 630** | `curl -I` kiểm `Content-Type: image/png` |
| `description` đề xuất | ~150–160 ký tự | Không fail build nhưng nên kiểm |
| `title` template | `%s — <BRAND.name>` | Trang chủ dùng `absolute` → **không** ra `X — X` |
| `sameAs` | bỏ giá trị `"#"` | `BRAND.social` toàn `"#"` → `sameAs` phải **vắng mặt** |
| `sitemap.xml` | không có URL query-string | grep `?danh-muc=`, `?tinh-thanh=`, `?page=` → 0 kết quả |
| `priority` | 0.0–1.0 | home 1.0 |

---

## 9. Giá sản phẩm *(chờ chốt gap #17 — giá 2 size L/XL)*

| Field | Ngưỡng hiện tại | Case biên |
|---|---|---|
| `price` | integer ≥ 0, đơn vị VND | `0`, `-1` (fail), `1`, `999999999`, `18.5` (thập phân → fail) |
| Hiển thị | `toLocaleString("vi-VN")` | `26000` → `26.000`; `0` → hiển thị gì? *(cần DD ghi rõ)* |

> ⚠️ **Gap #17 chưa chốt**: menu thật có 2 size L/XL với 2 giá. Khi chốt xong phải bổ sung biên cho
> `price_l`/`price_xl` (hoặc bảng variant) và case `price_xl < price_l` (dữ liệu vô lý — có validate không?).
> Xem `08-rui-ro-va-follow-up.md` Phần B2.

---

## 10. Bảng nhanh: field nào cần bao nhiêu case tối thiểu

| Loại field | Số case tối thiểu | Gồm |
|---|---|---|
| Text có min+max | **7** | rỗng, min-1, min, giữa, max, max+1, chỉ khoảng trắng |
| Text chỉ có min | 4 | rỗng, min-1, min, giữa |
| Optional text | 3 | rỗng (pass), hợp lệ, max+1 |
| Email optional | 4 | rỗng (pass), sai format, hợp lệ, thiếu `@` |
| Số nguyên | 5 | 0, âm, hợp lệ, thập phân, chữ |
| Select / enum | n+1 | mỗi option + 1 giá trị không tồn tại |
| Boolean / Switch | 2 | true, false |
| Date | 6 | đúng format, sai format, ngày không tồn tại, quá khứ, hôm nay, tương lai |
| Slug | 5 | rỗng (auto-gen), hợp lệ, hoa/dấu, trùng, quá dài |
| File upload | 6 | không chọn, đúng loại, sai mime, max-1, max, max+1 |
