---
name: test-case
description: Use when writing, reviewing, or executing test cases for the Oolong Gia Gia project — deriving test cases from a Detail Design, building a traceability matrix, applying boundary-value/equivalence/decision-table techniques, or planning UT/IT/E2E coverage. Triggers on "test case", "testcase", "TC", "kịch bản test", "viết test", "test plan", "coverage", "boundary value", "biên", "traceability", "QA", "kiểm thử", "review test case".
---

# Test Case — Oolong Gia Gia

Test case là **bằng chứng rằng DD đã được thoả**, không phải danh sách việc click cho vui.
Input là DD (skill `detail-design`); output phải truy vết được 1-1 về mã mục trong DD.

## Nguyên tắc số 1: mỗi test case chỉ kiểm 1 điều, và expected result phải tuyệt đối cụ thể

| ❌ Không được viết | ✅ Phải viết |
|---|---|
| Expected: "Hiển thị lỗi" | Expected: "Dưới input hiện `Số điện thoại không hợp lệ` màu destructive, `role="alert"`; form KHÔNG submit; không có row mới trong `contact_submissions`" |
| Expected: "Lưu thành công" | Expected: "Redirect tới `/admin/tin-tuc?created=<slug>`; toast xanh `Đã lưu`; row mới có `published_at = 2026-07-30`; reload `/tin-tuc` thấy bài mới ở đầu danh sách" |
| Steps: "Test form liên hệ" | Steps: 1. Mở `/lien-he` 2. Nhập `name = "Ab"` 3. Nhập `phone = "0912345678"` 4. Đợi >3s 5. Bấm `Gửi liên hệ` |
| Expected: "Không cho vào" | Expected: "HTTP 302 tới `/admin/login?next=%2Fadmin%2Ftin-tuc`; không có query nào tới `admin_users`" |

**Quy tắc**: expected result phải kiểm được ở **cả 3 tầng** khi có thể — UI thấy gì, DB có gì, network
trả gì. Test chỉ kiểm UI sẽ bỏ sót bug "hiện thành công nhưng không lưu".

## Format bảng test case (13 cột — không rút gọn)

Lưu vào `test-case/TC-<vùng>-<NNN>-<ten-ngan>.md`. Test case tham khảo sẵn có (đúng format, có ma trận
truy vết 100%): `test-case/TC-DATA-001-schema-tong-the.md`, `test-case/TC-ADM-001-quan-ly-san-pham.md`,
`test-case/TC-ADM-002-quan-ly-khuyen-mai.md`.

| TC ID | DD ref | Loại | Mức | Ưu tiên | Precondition | Test data | Steps | Expected result | Actual | Status | Tester | Note |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| TC-ADM-005-01 | DD-ADM-005-VAL01 | Normal | IT | High | Đã login admin | `title = "Trà sữa"` (9 ký tự) | 1.… 2.… | … | | | | |

- **TC ID**: `TC-<vùng>-<NNN>-<số 2 chữ số>` — vùng/NNN khớp mã DD
- **DD ref**: mã mục DD (`VAL01`, `ERR03`, `FLW02`, `SEC01`, `CAC03`…). **Trống là test case không hợp lệ**
- **Loại**: `Normal` (luồng đúng) / `Boundary` (biên) / `Abnormal` (lỗi) / `Security` / `Perf` / `A11y` / `Regression`
- **Mức**: `UT` / `IT` / `E2E` / `Manual`
- **Ưu tiên**: `High` (chặn release) / `Medium` / `Low`
- **Status**: `NT` (chưa test) / `Pass` / `Fail` / `Blocked` / `N/A`

## Kỹ thuật thiết kế test — bắt buộc áp dụng, không đoán mò

### 1. Phân hoạch tương đương (Equivalence Partitioning)
Mỗi field: **≥1 case hợp lệ + ≥1 case không hợp lệ cho từng lý do không hợp lệ**.
`phone` có 3 lý do fail (rỗng / quá ngắn / sai ký tự) → **3 case abnormal**, không phải 1.

### 2. Phân tích giá trị biên (BVA) — quan trọng nhất
Với mọi giới hạn `min`/`max`, test **3 điểm mỗi biên**: `biên-1`, `biên`, `biên+1`.
Giá trị biên cụ thể của dự án này: xem `references/boundary-values.md` — **dùng bảng đó, đừng tự nghĩ lại**.

### 3. Bảng quyết định (Decision Table)
Khi kết quả phụ thuộc ≥2 điều kiện. Ví dụ thật của dự án — đăng nhập:

| # | Email tồn tại | Mật khẩu đúng | `is_active` | `locked_until` còn hiệu lực | Kết quả |
|---|---|---|---|---|---|
| 1 | Có | Có | true | Không | Login OK, `failed_login_count` reset 0 |
| 2 | Có | Không | true | Không | `Email hoặc mật khẩu không đúng.` + counter +1 |
| 3 | Có | Có | **false** | Không | `Email hoặc mật khẩu không đúng.` *(không tiết lộ account bị vô hiệu)* |
| 4 | Có | Có | true | **Có** | Thông báo bị khoá — **kể cả mật khẩu đúng** |
| 5 | **Không** | — | — | — | `Email hoặc mật khẩu không đúng.` + **vẫn chạy 1 lần bcrypt** (timing) |

Case 3, 4, 5 là loại dễ bị bỏ sót nhất nếu không lập bảng.

### 4. Chuyển trạng thái (State Transition)
Cho entity có trạng thái. Vẽ đủ chuyển hợp lệ **và chuyển không hợp lệ**:
- `published: false → true → false`; `deleted_at: null → có giá trị` (soft delete) → thử truy cập URL cũ
- Submission: `new → contacted → done`; thử nhảy `new → done`; thử quay lại `done → new`
- Session: chưa login → login → đổi mật khẩu (session khác phải chết) → logout

### 5. Pairwise
Khi có ≥3 tham số tổ hợp (vd `category × published × searchParams.page`), không test hết tổ hợp —
phủ mọi **cặp** giá trị. Ghi rõ trong test plan là đã dùng pairwise và bỏ tổ hợp nào.

### 6. Error guessing — dựa trên rủi ro đã biết
`.claude/plans/demo-tea-admin/08-rui-ro-va-follow-up.md` Phần A có **40 gotcha đã biết**.
**Mỗi gotcha liên quan tới màn đang test phải có ≥1 test case.** Đây là nguồn error-guessing tốt nhất
vì nó là bug thật đã được dự đoán, không phải phỏng đoán.

## Quy tắc coverage — kiểm được bằng cách đếm

DD có bao nhiêu mã mục thì test case phải phủ hết. Tối thiểu:

| Mục DD | Số test case tối thiểu |
|---|---|
| Mỗi rule `VAL` | 1 hợp lệ + 1 không hợp lệ cho **từng lý do** fail + 3 case BVA nếu có min/max |
| Mỗi `ERR` | 1 |
| Mỗi nhánh trong `FLW` | 1 |
| Mỗi `SEC` | 1 (+ 1 case thử bypass) |
| Mỗi `CAC` | 1 (sửa data → kiểm trang public đã đổi) |
| Mỗi `SEO` | 1 (view source kiểm meta/JSON-LD thật) |
| Mỗi trạng thái màn hình (loading/rỗng/lỗi/404) | 1 |
| Mỗi breakpoint responsive | 1 |

**Ma trận truy vết** đặt ở cuối file test case — bắt buộc:

| DD ref | TC ID | Đã phủ |
|---|---|---|
| DD-ADM-005-VAL01 | TC-ADM-005-01, -02, -03 | ✅ |
| DD-ADM-005-ERR02 | — | ❌ **THIẾU** |

Dòng nào `❌` là test case chưa xong. Không được giao khi còn `❌`.

## Danh mục test BẮT BUỘC của dự án này

Đây là các nhóm mà kiến trúc dự án dễ sai nhất. Test case cho màn liên quan **phải** có các case này.

### A. Cache / revalidation — nhóm quan trọng nhất
> Bug #1 của dự án: "admin sửa rồi mà web không đổi".

- [ ] Sửa 1 record trong `/admin` → reload trang public tương ứng → **thấy đổi**
- [ ] Sửa record → kiểm **cả** trang chủ `/` (nhiều section render dữ liệu này)
- [ ] Đổi tên **danh mục** → Header dropdown + Footer đổi trên **mọi** trang *(test `revalidatePath("/", "layout")`)*
- [ ] Tạo record mới → URL detail mới truy cập được *(test `dynamicParams` + invalidate 404 đã cache)*
- [ ] Soft delete record → URL detail cũ trả 404

### B. Bảo mật / phân quyền
- [ ] Chưa login vào `/admin/*` → redirect `/admin/login?next=<path đã encode>`
- [ ] `curl -X POST` trực tiếp vào Server Action khi chưa login → bị chặn *(layout không phải ranh giới bảo mật)*
- [ ] `?next=//evil.com` và `?next=https://evil.com` → về `/admin`, **không** redirect ra ngoài
- [ ] Đã login vào `/admin/login` → redirect `/admin`
- [ ] Sai mật khẩu đủ ngưỡng → khoá; nhập **đúng** trong thời gian khoá vẫn bị chặn
- [ ] Đổi mật khẩu → session hiện tại sống, cookie cũ đã lưu (curl) **bị từ chối**
- [ ] Logout → back button không vào lại được
- [ ] `curl -I /admin` → có `X-Robots-Tag: noindex`
- [ ] Message lỗi login **không** tiết lộ email có tồn tại hay không

### C. Dữ liệu / soft delete / slug
- [ ] Slug tiếng Việt trùng sau khi bỏ dấu: tạo "Trà đào mùa hè" rồi "Tra dao mua he" → cái sau ra `-2`
- [ ] Title chỉ có emoji/dấu câu → slug fallback, **không crash**
- [ ] Soft delete → mất khỏi public + list admin, **row còn** trong DB với `deleted_at`
- [ ] Tạo lại record cùng tên sau khi xoá → ra `-2` *(slug cũ vẫn chiếm chỗ — đúng thiết kế)*
- [ ] Xoá danh mục còn con → message tiếng Việt rõ ràng, **không** phải lỗi Postgres thô
- [ ] `published = false` → mất khỏi public, **còn** trong list admin
- [ ] `published_at` ngày tương lai → chưa hiện trên public

### D. Form khách / lead
- [ ] Submit ở dev → có row `contact_submissions`, `netlify_synced = false`, **không** 404 `/__forms.html`
- [ ] Submit lại cùng form (không reload) → **không** tạo row thứ 2 *(idempotency theo `submission_id`)*
- [ ] Điền honeypot bằng devtools → trả **200** nhưng **không** có row *(drop âm thầm)*
- [ ] Submit trong <3s → 429
- [ ] Submit quá ngưỡng/IP/10 phút → 429
- [ ] `DATABASE_URL` sai → hiện error state, **không** hiện panel thành công
- [ ] Thêm field mới ở React mà quên `public/__forms.html` → giá trị bị bỏ *(test regression cho quy trình 6 chỗ)*

### E. Upload ảnh
- [ ] `npm run dev` (**không** `netlify dev`) → upload chạy qua adapter filesystem, **không throw**
- [ ] File 4MB+1 byte → báo lỗi tiếng Việt **phía client**, không gửi request
- [ ] `.svg` / `.pdf` → 415
- [ ] `curl -X POST /api/admin/upload` chưa login → bị chặn
- [ ] Ảnh hiện qua `next/image`, **không** cần `images.remotePatterns`
- [ ] `curl -I /api/media/<key>` → `Cache-Control: ...immutable` + `Content-Type` đúng

### F. SEO
- [ ] Mọi page có `<meta name="description">` *(view source)*
- [ ] `/sitemap.xml` đủ route, **không** có URL query-string
- [ ] `/robots.txt` disallow `/admin`, `/api/`, `/__forms.html`
- [ ] JSON-LD hợp lệ: Product có `priceCurrency: "VND"`; NewsArticle có `datePublished`
- [ ] Organization **không** có `sameAs: ["#"]`
- [ ] FAQPage chỉ trên `/hoi-dap`, **không** trên `/nhuong-quyen`
- [ ] Slug sai → 404 brand-styled, `noindex`, title `Không tìm thấy trang`
- [ ] Đúng 1 `<h1>` mỗi trang

### G. A11y / responsive / i18n
- [ ] Tab keyboard tới dropdown Header → submenu mở được, `Escape` đóng
- [ ] Mọi lỗi form có `role="alert"`
- [ ] Bật `prefers-reduced-motion` → nội dung vẫn hiện đủ, không bị chặn
- [ ] Test breakpoint mobile trước *(site nhiều user mobile)*
- [ ] 100% text UI tiếng Việt, kể cả message lỗi và empty state

### H. Regression sau mỗi thay đổi kiến trúc
- [ ] Sau tách route group: click **cả 10 URL** public
- [ ] Sau rebrand: `grep -rn "Demo Tea" app components lib data` → rỗng
- [ ] `npx tsc --noEmit` + `npm run lint` + `npm run build` xanh

## Công cụ thực thi

| Cần test gì | Dùng gì |
|---|---|
| Luồng UI, responsive, screenshot bằng chứng | **Playwright MCP** (có sẵn) |
| API, header, status code | `curl -i` — ghi sẵn lệnh vào cột Steps |
| DB thật sau thao tác | `npm run db:studio` hoặc query trực tiếp |
| Type / lint / build | `npx tsc --noEmit`, `npm run lint`, `npm run build` |
| JSON-LD | Rich Results Test *(sau deploy)* |
| OG image | Facebook Sharing Debugger + LinkedIn Post Inspector *(sau deploy)* |

**Bằng chứng**: case `High` bắt buộc có screenshot hoặc output lệnh dán vào cột Actual. Ghi "Pass"
không kèm bằng chứng cho case High là không đạt.

## Báo cáo kết quả — trung thực

- Fail thì ghi `Fail` + **output/screenshot thật** + mô tả khác biệt so với expected. **Không** ghi
  "Pass (có lỗi nhỏ)"
- Không test được thì ghi `Blocked` + lý do, **không** ghi `Pass`
- Chỉ chạy được `tsc` mà không chạy được `build` (vd thiếu `DATABASE_URL`) → nói rõ, đừng coi như đã verify
- Bug phát hiện → tạo entry trong `PROGRESS.md` mục "Ghi chú phát sinh", và nếu là gotcha mới thì thêm
  vào `08-rui-ro-va-follow-up.md`

## Checklist review test case

- [ ] Mọi TC có `DD ref` cụ thể (không trống, không ghi "DD chung")
- [ ] Mọi TC chỉ kiểm **1** điều
- [ ] Expected result cụ thể tới mức 2 người test độc lập ra cùng kết luận
- [ ] Expected có kiểm **DB/network**, không chỉ UI
- [ ] Có case BVA cho **mọi** field có min/max, lấy từ `references/boundary-values.md`
- [ ] Có ≥1 case abnormal cho **từng lý do** fail (không gộp)
- [ ] Có case Security cho mọi mục `SEC` trong DD
- [ ] Có case cho **cache/revalidation** *(nhóm A) — dễ quên nhất*
- [ ] Có ma trận truy vết, **không còn dòng ❌**
- [ ] Mọi test data cụ thể (không "nhập text bất kỳ")
- [ ] Message kỳ vọng ghi **nguyên văn tiếng Việt** như trong DD
