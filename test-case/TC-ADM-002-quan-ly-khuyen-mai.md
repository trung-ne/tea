# TC-ADM-002 — Test case: Quản lý khuyến mãi

| | |
|---|---|
| **Mã TC** | TC-ADM-002 |
| **DD nguồn** | `doc/DD-ADM-002-FE-quan-ly-khuyen-mai.md` + `doc/DD-API-002-khuyen-mai-actions.md` + `doc/DD-BE-002-khuyen-mai-data.md` (ver 1.0 cả 3) |
| **Môi trường** | Local (`npm run dev`) |
| **Version / Ngày** | 1.0 · 2026-08-01 |

## 0. Điều kiện chung
| | |
|---|---|
| Tài khoản test | admin seed |
| Dữ liệu nền | 1 sản phẩm published để test badge |

## 1. Kỹ thuật đã áp dụng
- [x] Chuyển trạng thái — khuyến mãi theo ngày (bảng quyết định dùng chung với TC-DATA-001 mục 2)
- [x] Phân tích giá trị biên
- [x] Error guessing từ #28, #29

## 2. Test case

### 2.1 Luồng chính

| TC ID | DD ref | Loại | Mức | Ưu tiên | Precondition | Test data | Steps | Expected result | Status |
|---|---|---|---|---|---|---|---|---|---|
| TC-ADM-002-01 | FLW10 | Normal | E2E | High | Đã login | title="Mua 5 tặng 1", showOnHome=true, showOnProducts=true | Tạo khuyến mãi | Redirect `/admin/khuyen-mai?created=mua-5-tang-1`; hiện ở `PromotionStrip` trang chủ **và** badge sản phẩm | NT |
| TC-ADM-002-02 | mục 3.2 | Normal | E2E | High | | Không nhập `startsAt`/`endsAt` | Tạo | Hiện vĩnh viễn, cột "Thời gian" list admin hiện `Vô hạn` | NT |
| TC-ADM-002-03 | FLW11 | Normal | E2E | High | Khuyến mãi tồn tại | Sửa `badgeText` | 1. Sửa<br>2. Lưu<br>3. Reload trang chủ, `/khuyen-mai`, product detail | **Cả 3 nơi** đổi ngay (test đủ 6 `revalidatePath`) | NT |

### 2.2 Chuyển trạng thái (từ bảng quyết định TC-DATA-001 mục 2)

| TC ID | DD ref | `startsAt` | `endsAt` | Expected trạng thái list admin | Expected hiện public | Status |
|---|---|---|---|---|---|---|
| TC-ADM-002-10 | UI03 | NULL | NULL | 🟢 Đang chạy | Có | NT |
| TC-ADM-002-11 | UI03 | ngày mai | NULL | ⚪ Chưa bắt đầu | Không | NT |
| TC-ADM-002-12 | UI03 | NULL | hôm qua | ⚫ Đã kết thúc | Không | NT |
| TC-ADM-002-13 | UI03 | hôm qua | ngày mai | 🟢 Đang chạy | Có | NT |
| TC-ADM-002-14 | UI03 | — | — | 📝 Bản nháp (published=false, bất kể ngày) | Không | NT |

### 2.3 Giá trị biên

| TC ID | DD ref | Field | Giá trị | Kỳ vọng | Status |
|---|---|---|---|---|---|
| TC-ADM-002-20 | VAL01 | `title` | 4 ký tự | FAIL | NT |
| TC-ADM-002-21 | VAL01 | `title` | 5 ký tự | PASS | NT |
| TC-ADM-002-22 | VAL02 | `badgeText` | 60 ký tự | PASS | NT |
| TC-ADM-002-23 | VAL02 | `badgeText` | 61 ký tự | FAIL — `Text badge tối đa 60 ký tự` | NT |
| TC-ADM-002-24 | VAL05 | `endsAt` = `startsAt` - 1 ngày | | FAIL — `Ngày kết thúc phải sau ngày bắt đầu` | NT |
| TC-ADM-002-25 | VAL05 | `endsAt` = `startsAt` (cùng ngày) | | PASS (biên — khuyến mãi 1 ngày hợp lệ) | NT |
| TC-ADM-002-26 | VAL04 | `startsAt` = `2026-02-30` | | FAIL — `Ngày không hợp lệ (YYYY-MM-DD)` | NT |
| TC-ADM-002-27 | VAL03 | `linkUrl` = `"javascript:alert(1)"` | | FAIL hoặc bị strip — **kiểm rõ hành vi, không được render thành href thực thi được** | NT |

### 2.4 Luồng lỗi

| TC ID | DD ref | Điều kiện | Expected result | Status |
|---|---|---|---|---|
| TC-ADM-002-30 | ERR01 | Truy cập `/khuyen-mai/slug-khong-ton-tai` | `notFound()` → 404 | NT |
| TC-ADM-002-31 | ERR01 | Truy cập `/khuyen-mai/[slug]` của khuyến mãi **đã hết hạn** | 404 (không phải hiện nội dung cũ) | NT |
| TC-ADM-002-32 | ERR02 | DB lỗi khi lưu | Toast lỗi, giữ form | NT |

### 2.5 Cache — nhóm quan trọng nhất của DD này

| TC ID | DD ref | Steps | Expected result | Status |
|---|---|---|---|---|
| TC-ADM-002-40 | FLW11 (6 revalidatePath) | 1. Tạo khuyến mãi mới `showOnHome=true`<br>2. Reload `/` ngay | Hiện ngay, không cần đợi | NT |
| TC-ADM-002-41 | | Tương tự với `showOnProducts=true` → reload `/san-pham/[slug]` | Badge hiện ngay | NT |
| TC-ADM-002-42 | | Sửa `showOnHome` từ true→false | Biến mất khỏi trang chủ ngay | NT |

### 2.6 SEO

| TC ID | DD ref | Kiểm gì | Expected result | Status |
|---|---|---|---|---|
| TC-ADM-002-50 | SEO04 | View source `/khuyen-mai` | JSON-LD `ItemList` chứa `Offer`, không có `FAQPage` | NT |
| TC-ADM-002-51 | SEO05 | `/sitemap.xml` | Chứa slug khuyến mãi active, **không** chứa slug đã hết hạn | NT |

## 3. Ma trận truy vết

| DD ref | TC ID phủ | Trạng thái |
|---|---|---|
| VAL01,02,03,04,05 | -20,-21,-22,-23,-24,-25,-26,-27 | ✅ |
| FLW10/11 | -01,-02,-03 | ✅ |
| UI03 (trạng thái) | -10 đến -14 | ✅ |
| ERR01/02 | -30,-31,-32 | ✅ |
| CAC (6 revalidatePath) | -40,-41,-42 | ✅ |
| SEO04/05 | -50,-51 | ✅ |

**Độ phủ**: 6/6 nhóm = 100%.

## 4. Gotcha đã biết được phủ

| # | Nội dung | TC phủ |
|---|---|---|
| 28 | `CURRENT_DATE` + cache trễ 1h | Ghi nhận trong DD, không test được bằng case tự động (cần đợi thật hoặc mock thời gian) |
| 29 | `revalidatePromotions()` dễ thiếu path | -03, -40, -41 |

## 5. Kết luận

| | |
|---|---|
| Tổng TC | 22 |
| Trạng thái | Chưa chạy — chờ Bước 11 (CRUD khuyến mãi) + Bước 13.5 (trang public) |
