# TC-ADM-001 — Test case: Quản lý sản phẩm (giá theo size)

| | |
|---|---|
| **Mã TC** | TC-ADM-001 |
| **DD nguồn** | `doc/DD-ADM-001-FE-quan-ly-san-pham.md` + `doc/DD-API-001-san-pham-actions.md` + `doc/DD-BE-001-san-pham-data.md` (ver 1.0 cả 3) |
| **Môi trường** | Local (`npm run dev`) |
| **Version / Ngày** | 1.0 · 2026-08-01 |

## 0. Điều kiện chung

| | |
|---|---|
| Tài khoản test | admin seed từ `npm run db:seed:admin` |
| Dữ liệu nền | ≥2 danh mục sản phẩm published, 1 danh mục draft |

## 1. Kỹ thuật đã áp dụng

- [x] Phân hoạch tương đương — mỗi field validate
- [x] Phân tích giá trị biên — `references/boundary-values.md` mục 9 + mục 10 (upload)
- [x] Error guessing từ `08-rui-ro-va-follow-up.md` #15, #20, #27

## 2. Test case

### 2.1 Luồng chính (Normal)

| TC ID | DD ref | Loại | Mức | Ưu tiên | Precondition | Test data | Steps | Expected result | Status |
|---|---|---|---|---|---|---|---|---|---|
| TC-ADM-001-01 | FLW10 | Normal | E2E | High | Đã login admin | name="Trà Sữa Test", 2 variant (L=26000, XL=32000) | 1. Mở `/admin/san-pham/moi`<br>2. Điền form, thêm 2 dòng variant<br>3. Bấm Lưu | **UI**: redirect `/admin/san-pham?created=tra-sua-test`, toast "Đã lưu"<br>**DB**: 1 row `products` + 2 row `product_variants`<br>**Network**: request thành công | NT |
| TC-ADM-001-02 | FLW02 | Normal | E2E | High | Sản phẩm đã tồn tại | | Mở `/admin/san-pham/[id]` | Form điền sẵn đúng 2 dòng variant theo thứ tự `sort_order` | NT |
| TC-ADM-001-03 | FLW11 | Normal | E2E | High | Sản phẩm 2 variant | Sửa giá XL 32000→35000 | 1. Sửa<br>2. Lưu<br>3. Reload `/san-pham/[slug]` | **UI public**: giá mới hiện ngay (26.000–35.000đ) | NT |
| TC-ADM-001-04 | FLW12 | Normal | E2E | High | Sản phẩm tồn tại | | Bấm Xoá → xác nhận | Sản phẩm mất khỏi `/san-pham` và list admin; row còn trong DB với `deleted_at` | NT |

### 2.2 Giá trị biên (Boundary)

| TC ID | DD ref | Field | Giá trị | Kỳ vọng | Status |
|---|---|---|---|---|---|
| TC-ADM-001-10 | VAL01 | `name` | 1 ký tự | FAIL — `Vui lòng nhập tên sản phẩm` | NT |
| TC-ADM-001-11 | VAL01 | `name` | 2 ký tự | PASS | NT |
| TC-ADM-001-12 | VAL01 | `name` | 200 ký tự | PASS | NT |
| TC-ADM-001-13 | VAL01 | `name` | 201 ký tự | FAIL | NT |
| TC-ADM-001-14 | VAL06 | `variants` | 0 dòng (xoá hết trong `VariantRepeater`) | FAIL — `Cần ít nhất 1 mức giá`, nút Lưu không submit được | NT |
| TC-ADM-001-15 | VAL06 | `variants` | 1 dòng | PASS | NT |
| TC-ADM-001-16 | VAL06 | `variants` | 10 dòng | PASS | NT |
| TC-ADM-001-17 | VAL06 | `variants` | 11 dòng (nút "Thêm mức giá" lần 11) | Nút bị disable ở dòng 10, hoặc FAIL nếu bypass — `Tối đa 10 mức giá` | NT |
| TC-ADM-001-18 | VAL08 | `variants[0].price` | `-1` | FAIL — `Giá không hợp lệ` | NT |
| TC-ADM-001-19 | VAL08 | `variants[0].price` | `0` | PASS *(sản phẩm miễn phí/quà tặng hợp lệ)* | NT |
| TC-ADM-001-20 | VAL08 | `variants[0].price` | `100000000` | PASS | NT |
| TC-ADM-001-21 | VAL08 | `variants[0].price` | `100000001` | FAIL | NT |
| TC-ADM-001-22 | VAL09 | 2 variant cùng `sizeLabel="L"` | | FAIL — `Size bị trùng`, chỉ ra đúng dòng lỗi | NT |
| TC-ADM-001-23 | VAL03 | `slug` | `Trà-Sữa` (hoa + dấu) | FAIL — `Slug chỉ gồm chữ thường, số và dấu gạch ngang` | NT |

### 2.3 Luồng lỗi (Abnormal)

| TC ID | DD ref | Điều kiện | Cách tạo | Expected result | Status |
|---|---|---|---|---|---|
| TC-ADM-001-30 | ERR01 | Sửa sản phẩm không tồn tại | Vào `/admin/san-pham/999999` | `notFound()` → 404 admin | NT |
| TC-ADM-001-31 | ERR02 | DB lỗi lúc lưu | Đổi `DATABASE_URL` sai tạm thời | Toast `Không lưu được sản phẩm. Vui lòng thử lại.`, form giữ nguyên dữ liệu đã nhập | NT |
| TC-ADM-001-32 | mục 15 | Slug trùng sau bỏ dấu | Tạo "Trà đào mùa hè" rồi "Tra dao mua he" | Sản phẩm 2 có slug `tra-dao-mua-he-2` | NT |
| TC-ADM-001-33 | mục 6.2 | Xoá rồi tạo lại cùng tên | Xoá "Trà Sữa Test", tạo lại "Trà Sữa Test" | Slug mới là `tra-sua-test-2` (slug cũ vẫn chiếm chỗ — **đúng thiết kế**) | NT |
| TC-ADM-001-34 | ERR03 | Chọn category đã bị xoá (giả lập) | | FAIL — `Vui lòng chọn danh mục` | NT |

### 2.4 Bảo mật (Security)

| TC ID | DD ref | Kịch bản | Cách thực hiện | Expected result | Status |
|---|---|---|---|---|---|
| TC-ADM-001-40 | SEC01 | Gọi action khi chưa login | `curl -X POST http://localhost:3000/admin/san-pham` (không cookie) | Redirect `/admin/login?next=...`, **không** có thay đổi DB | NT |
| TC-ADM-001-41 | mục 6.1 | POST trực tiếp Server Action bỏ qua UI | curl form data trực tiếp tới action endpoint không cookie | Bị `requireAdmin()` chặn | NT |

### 2.5 Cache / revalidation *(bắt buộc)*

| TC ID | DD ref | Steps | Expected result | Status |
|---|---|---|---|---|
| TC-ADM-001-50 | CAC03 | 1. Sửa giá 1 sản phẩm<br>2. Reload `/`, `/san-pham`, `/san-pham/[slug]`, `/san-pham/danh-muc/[slug-cu]` | Tất cả cập nhật ngay | NT |
| TC-ADM-001-51 | CAC04 | Đổi `categoryId` sản phẩm từ A sang B | Cả `/san-pham/danh-muc/A` (mất sản phẩm) và `/san-pham/danh-muc/B` (thêm sản phẩm) đều đổi | NT |

### 2.6 SEO

| TC ID | DD ref | Kiểm gì | Expected result | Status |
|---|---|---|---|---|
| TC-ADM-001-60 | mục 13 | JSON-LD sản phẩm 1 giá | `Offer` với `price` string | NT |
| TC-ADM-001-61 | mục 13 | JSON-LD sản phẩm 2 giá | `AggregateOffer` với `lowPrice`, `highPrice`, `offerCount: 2` | NT |

## 3. Ma trận truy vết

| DD ref | TC ID phủ | Trạng thái |
|---|---|---|
| VAL01 | -10,-11,-12,-13 | ✅ |
| VAL03 | -23 | ✅ |
| VAL06 | -14,-15,-16,-17 | ✅ |
| VAL08 | -18,-19,-20,-21 | ✅ |
| VAL09 | -22 | ✅ |
| FLW10/11/12 | -01,-02,-03,-04 | ✅ |
| ERR01-04 | -30,-31,-34 | ✅ |
| SEC01 | -40,-41 | ✅ |
| CAC03/04 | -50,-51 | ✅ |
| SEO (Offer/AggregateOffer) | -60,-61 | ✅ |

**Độ phủ**: 10/10 nhóm DD ref chính = 100%.

## 4. Lệnh dùng lại

```bash
npx tsc --noEmit && npm run lint && npm run build
curl -i -X POST http://localhost:3000/admin/san-pham
npm run db:studio
```

## 5. Gotcha đã biết được phủ

| # | Nội dung | TC phủ |
|---|---|---|
| 15 | Slug tiếng Việt trùng | -32, -33 |
| 20 | Không transaction, dùng `db.batch()` | -03 (gián tiếp qua update thành công) |
| 27 | Cascade variant | TC-DATA-001-20 (chéo tham chiếu) |

## 6. Kết luận

| | |
|---|---|
| Tổng TC | 21 |
| Trạng thái | Chưa chạy — chờ Bước 11 (CRUD sản phẩm) hoàn thành |
