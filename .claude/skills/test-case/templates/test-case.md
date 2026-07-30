# TC-<VÙNG>-<NNN> — Test case: <Tên màn hình / API>

| | |
|---|---|
| **Mã TC** | TC-<VÙNG>-<NNN> |
| **DD nguồn** | `docs/dd/DD-<VÙNG>-<NNN>-<ten>.md` ver `<x.y>` |
| **Phạm vi test** | |
| **Môi trường** | Local (`npm run dev`) / Deploy preview / Production |
| **Version / Ngày** | 1.0 · YYYY-MM-DD |
| **Người viết / Người test** | |
| **Kết quả tổng** | `<pass>/<total>` · Fail: `<n>` · Blocked: `<n>` |

## Lịch sử
| Ver | Ngày | Người | Nội dung |
|---|---|---|---|
| 1.0 | | | Tạo mới từ DD ver x.y |

## 0. Điều kiện chung (áp dụng mọi TC nếu không ghi khác)

| | |
|---|---|
| DB | Đã `npm run db:migrate` + `db:seed` + `db:seed:admin` |
| Tài khoản test | `<email>` / `<mật khẩu>` |
| Trạng thái đăng nhập | *(ghi rõ từng TC nếu khác)* |
| Dữ liệu nền | *(vd: có ≥9 sản phẩm published để test phân trang)* |
| Reset giữa các TC | *(vd: xoá row test trong `contact_submissions`)* |

## 1. Kỹ thuật thiết kế đã áp dụng

- [ ] Phân hoạch tương đương — mỗi field ≥1 hợp lệ + 1 case cho **từng lý do** không hợp lệ
- [ ] Phân tích giá trị biên — lấy từ `.claude/skills/test-case/references/boundary-values.md`
- [ ] Bảng quyết định — cho logic ≥2 điều kiện *(dán bảng ở mục 2)*
- [ ] Chuyển trạng thái — cho entity có state *(dán sơ đồ ở mục 2)*
- [ ] Pairwise — nếu ≥3 tham số tổ hợp; ghi rõ bỏ tổ hợp nào
- [ ] Error guessing từ `08-rui-ro-va-follow-up.md` Phần A *(liệt kê gotcha đã phủ ở mục 6)*

## 2. Bảng quyết định / sơ đồ trạng thái

*(Dán bảng quyết định hoặc mermaid state diagram nếu có. Không có thì ghi "Không áp dụng — <lý do>".)*

## 3. Test case

> Quy ước: TC ID `TC-<VÙNG>-<NNN>-<số 2 chữ số>` · Loại `Normal|Boundary|Abnormal|Security|Perf|A11y|Regression`
> · Mức `UT|IT|E2E|Manual` · Ưu tiên `High|Medium|Low` · Status `NT|Pass|Fail|Blocked|N/A`

### 3.1 Luồng chính (Normal)

| TC ID | DD ref | Loại | Mức | Ưu tiên | Precondition | Test data | Steps | Expected result | Actual | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| TC-x-01 | FLW01 | Normal | E2E | High | | | 1.<br>2.<br>3. | **UI**: <br>**DB**: <br>**Network**: | | NT |

### 3.2 Giá trị biên (Boundary)

| TC ID | DD ref | Field | Giá trị | Kỳ vọng | Actual | Status |
|---|---|---|---|---|---|---|
| TC-x-10 | VAL01 | `title` | 4 ký tự (min-1) | FAIL — `Tiêu đề tối thiểu 5 ký tự` | | NT |
| TC-x-11 | VAL01 | `title` | 5 ký tự (min) | PASS | | NT |
| TC-x-12 | VAL01 | `title` | 250 ký tự (max) | PASS | | NT |
| TC-x-13 | VAL01 | `title` | 251 ký tự (max+1) | FAIL | | NT |

### 3.3 Luồng lỗi (Abnormal)

| TC ID | DD ref | Điều kiện lỗi | Cách tạo | Expected result | Actual | Status |
|---|---|---|---|---|---|---|
| TC-x-20 | ERR02 | DB không kết nối | Đổi `DATABASE_URL` sai rồi restart | Hiện lỗi tiếng Việt, **không** hiện panel thành công, không mất dữ liệu đã nhập | | NT |

### 3.4 Bảo mật (Security)

| TC ID | DD ref | Kịch bản tấn công | Cách thực hiện | Expected result | Actual | Status |
|---|---|---|---|---|---|---|
| TC-x-30 | SEC01 | Gọi Server Action khi chưa login | `curl -X POST <url>` | Bị `requireAdmin()` chặn, **không** có thay đổi trong DB | | NT |
| TC-x-31 | SEC07 | Open redirect | `/admin/login?next=//evil.com` | Sau login → `/admin`, **không** ra ngoài domain | | NT |

### 3.5 Cache / revalidation *(BẮT BUỘC — bug #1 của dự án)*

| TC ID | DD ref | Steps | Expected result | Actual | Status |
|---|---|---|---|---|---|
| TC-x-40 | CAC03 | 1. Sửa `<field>` trong `/admin/<x>`<br>2. Lưu<br>3. Reload trang public `<url>`<br>4. Reload `/` | Cả 2 trang **thấy giá trị mới ngay**, không cần rebuild | | NT |
| TC-x-41 | CAC04 | Đổi tên **danh mục** → kiểm Header dropdown + Footer ở 3 trang khác nhau | Đổi ở **mọi** trang *(test `revalidatePath("/", "layout")`)* | | NT |

### 3.6 SEO *(cho trang public)*

| TC ID | DD ref | Kiểm gì | Cách kiểm | Expected result | Actual | Status |
|---|---|---|---|---|---|---|
| TC-x-50 | SEO02 | `<meta name="description">` | View source | Đúng nguyên văn trong DD | | NT |
| TC-x-51 | SEO04 | JSON-LD | View source + paste vào Rich Results Test | Schema hợp lệ, `priceCurrency: "VND"` | | NT |

### 3.7 A11y / Responsive

| TC ID | DD ref | Kiểm gì | Expected result | Actual | Status |
|---|---|---|---|---|---|
| TC-x-60 | NFR04 | Điều hướng bằng keyboard (Tab / Enter / Escape) | Tới được mọi control; dropdown mở/đóng được | | NT |
| TC-x-61 | NFR05 | Bật `prefers-reduced-motion` | Nội dung hiện đủ, không bị animation chặn | | NT |
| TC-x-62 | UI/3.4 | Mobile < 640px | Bố cục đúng DD, không tràn ngang | | NT |

## 4. Ma trận truy vết *(BẮT BUỘC — không được còn dòng ❌)*

| DD ref | Nội dung DD | TC ID phủ | Trạng thái |
|---|---|---|---|
| VAL01 | | TC-x-10, -11, -12, -13 | ✅ |
| ERR02 | | TC-x-20 | ✅ |
| CAC03 | | — | ❌ **THIẾU** |

**Độ phủ**: `<số DD ref đã phủ>/<tổng DD ref>` = `<%>`
*(Chưa 100% thì không được giao. Mục nào cố ý không test → ghi `N/A` + lý do, không để `❌`.)*

## 5. Lệnh dùng lại khi test

```bash
# type/lint/build
npx tsc --noEmit && npm run lint && npm run build

# kiểm DB sau thao tác
npm run db:studio

# API
curl -i -X POST http://localhost:3000/api/... -H "Content-Type: application/json" -d '{...}'

# chưa login -> phải bị chặn
curl -i http://localhost:3000/admin

# header
curl -I http://localhost:3000/api/media/<key>
```

## 6. Gotcha đã biết được phủ

Từ `.claude/plans/demo-tea-admin/08-rui-ro-va-follow-up.md` Phần A:

| # gotcha | Nội dung | TC phủ |
|---|---|---|
| | | |

## 7. Bug phát hiện

| # | TC ID | Mô tả | Mức | Bằng chứng | Trạng thái | Đã ghi vào PROGRESS.md? |
|---|---|---|---|---|---|---|
| | | | Blocker/Major/Minor | screenshot / output | Open/Fixed | |

## 8. Kết luận

| | |
|---|---|
| Tổng TC | |
| Pass / Fail / Blocked / N/A | |
| Độ phủ DD | `<%>` |
| **Đủ điều kiện release?** | Có / Không — `<lý do nếu Không>` |
| Rủi ro còn lại | |

> Case `High` phải có **bằng chứng** (screenshot Playwright MCP hoặc output lệnh) dán vào cột Actual.
> Ghi `Pass` cho case High mà không có bằng chứng là **không đạt**.
> Không test được thì ghi `Blocked` + lý do — **không** ghi `Pass`.
