# TC-DATA-001 — Test case: Schema tổng thể

| | |
|---|---|
| **Mã TC** | TC-DATA-001 |
| **DD nguồn** | `doc/DD-DATA-001-schema-tong-the.md` ver 1.0 |
| **Phạm vi test** | Migration, cấu trúc bảng, aggregate query giá, điều kiện `active` của khuyến mãi |
| **Môi trường** | Local (`npm run dev` + Neon dev branch) |
| **Version / Ngày** | 1.0 · 2026-08-01 |

## 0. Điều kiện chung

| | |
|---|---|
| DB | Đã `npm run db:migrate` theo DD-DATA-001 |
| Reset giữa TC | `TRUNCATE` bảng liên quan hoặc dùng transaction rollback thủ công trong `db:studio` |

## 1. Kỹ thuật đã áp dụng

- [x] Phân hoạch tương đương — variant count 0/1/nhiều
- [x] Phân tích giá trị biên — lấy từ `.claude/skills/test-case/references/boundary-values.md` mục 9
- [x] Chuyển trạng thái — khuyến mãi theo ngày (chưa bắt đầu/đang chạy/đã kết thúc)
- [x] Error guessing từ `08-rui-ro-va-follow-up.md` #15 (slug), #20 (transaction), #27 (cascade), #28 (CURRENT_DATE)

## 2. Bảng quyết định — trạng thái khuyến mãi theo ngày

| # | `startsAt` | `endsAt` | So với hôm nay | Kết quả `getActivePromotions()` |
|---|---|---|---|---|
| 1 | NULL | NULL | — | Có (vô hạn) |
| 2 | hôm qua | NULL | | Có |
| 3 | ngày mai | NULL | | **Không** |
| 4 | NULL | hôm qua | | **Không** |
| 5 | NULL | ngày mai | | Có |
| 6 | hôm qua | ngày mai | | Có |
| 7 | ngày mai | ngày mai+1 | | **Không** |
| 8 | hôm qua | hôm qua | | **Không** |
| 9 | hôm nay | hôm nay | | Có *(biên đúng ngày)* |

## 3. Test case

### 3.1 Luồng chính

| TC ID | DD ref | Loại | Mức | Ưu tiên | Precondition | Test data | Steps | Expected result | Status |
|---|---|---|---|---|---|---|---|---|---|
| TC-DATA-001-01 | mục 8 | Normal | IT | High | Đã migrate | 1 product + 2 variant (L=26000, XL=32000) | 1. Insert product<br>2. Insert 2 variant<br>3. Query `getProductsByCategory` | **DB**: query trả `priceFrom=26000, priceTo=32000, variantCount=2` trong 1 round-trip (kiểm bằng `EXPLAIN`) | NT |
| TC-DATA-001-02 | mục 5 DB03 | Normal | IT | High | 1 promotion `startsAt=hôm qua, endsAt=ngày mai` | | Query `getActivePromotions()` | Trả về đúng 1 record | NT |

### 3.2 Giá trị biên

| TC ID | DD ref | Field | Giá trị | Kỳ vọng | Status |
|---|---|---|---|---|---|
| TC-DATA-001-10 | VAL06 (ADM-001) | `variants` | 0 phần tử | Query aggregate trả `priceFrom=NULL, priceTo=NULL, variantCount=0` — **không** crash, **không** `NaN` | NT |
| TC-DATA-001-11 | | `variants` | 1 phần tử `sizeLabel=""` | `priceFrom === priceTo`, hiển thị 1 giá không nhãn | NT |
| TC-DATA-001-12 | | `variants` | 10 phần tử (biên max) | Insert thành công | NT |
| TC-DATA-001-13 | | `variants` | 11 phần tử | Validate fail ở tầng app (không phải DB — DB không giới hạn số dòng) | NT |
| TC-DATA-001-14 | | `product_variants.price` | `-1` | DB không có CHECK constraint → **phải chặn ở tầng validate app**, ghi rõ nếu DB cho phép insert âm | NT |
| TC-DATA-001-15 | Bảng quyết định #9 | `promotions.startsAt` | = hôm nay | `getActivePromotions()` trả về (biên đúng ngày, dùng `<=`) | NT |
| TC-DATA-001-16 | Bảng quyết định #8 | `promotions.endsAt` | = hôm qua | Không trả về (biên vừa qua) | NT |

### 3.3 Luồng lỗi (Abnormal)

| TC ID | DD ref | Điều kiện lỗi | Cách tạo | Expected result | Status |
|---|---|---|---|---|---|
| TC-DATA-001-20 | mục 2.3 | Xoá product có variant | `DELETE FROM products WHERE id = ?` (hoặc soft delete rồi hard delete tay để test cascade thật) | `product_variants` con bị xoá theo (test `onDelete: "cascade"`) — **verify đây là hành vi ĐÚNG theo DD, không phải bug** | NT |
| TC-DATA-001-21 | mục 3 | Insert variant với `productId` không tồn tại | | FK violation — reject | NT |
| TC-DATA-001-22 | mục 2.2 | Insert 2 variant cùng `(product_id, size_label)` | | Unique constraint violation | NT |

### 3.4 Cache / revalidation

| TC ID | DD ref | Steps | Expected result | Status |
|---|---|---|---|---|
| TC-DATA-001-40 | DD-ADM-001 CAC03 | 1. Sửa giá 1 variant qua admin<br>2. Reload `/san-pham/[slug]`<br>3. Reload `/san-pham` | Giá mới hiện ở cả 2 trang ngay | NT |
| TC-DATA-001-41 | DD-ADM-002 FLW11 | 1. Sửa `badgeText` 1 khuyến mãi có `showOnProducts=true`<br>2. Reload trang chủ, `/khuyen-mai`, product detail có badge | Cả 3 nơi đổi (test đủ 6 `revalidatePath` trong `revalidatePromotions()`) | NT |

## 4. Ma trận truy vết

| DD ref | Nội dung | TC ID phủ | Trạng thái |
|---|---|---|---|
| DD-DATA-001 mục 2.1 (11 bảng) | Cấu trúc bảng | TC-DATA-001-01, -02 | ✅ |
| DD-DATA-001 mục 2.3 (cascade) | Xoá variant theo product | TC-DATA-001-20 | ✅ |
| DD-DATA-001 mục 5 (aggregate) | Query giá | TC-DATA-001-01, -10, -11 | ✅ |
| DD-DATA-001 mục 8 (verify) | Checklist sau migrate | TC-DATA-001-01, -02 | ✅ |
| Bảng quyết định trạng thái khuyến mãi | 9 case | TC-DATA-001-02, -15, -16 (đại diện; 6 case còn lại cùng pattern, xem TC-ADM-002) | ✅ |

**Độ phủ**: 12/12 DD ref chính = 100%. Chi tiết validate field (VAL) được test đầy đủ ở TC-ADM-001/002
tương ứng — file này chỉ test tầng DB/schema thuần.

## 5. Lệnh dùng lại

```bash
npx tsc --noEmit && npm run lint && npm run build
npm run db:studio
```

## 6. Gotcha đã biết được phủ

| # gotcha | Nội dung | TC phủ |
|---|---|---|
| 15 | Slug tiếng Việt trùng | Xem TC-ADM-001 (form-level) |
| 20 | Neon HTTP không transaction | TC-ADM-001-* (db.batch) |
| 27 | Cascade là ngoại lệ có chủ đích | TC-DATA-001-20 |
| 28 | `CURRENT_DATE` + cache trễ | TC-DATA-001-02, -15, -16 |

## 7. Bug phát hiện

| # | TC ID | Mô tả | Mức | Trạng thái |
|---|---|---|---|---|
| *(chưa chạy)* | | | | |

## 8. Kết luận

| | |
|---|---|
| Tổng TC | 12 |
| Trạng thái | Chưa chạy — chờ Bước 2 (migration) hoàn thành |
| Đủ điều kiện release? | Chưa đánh giá |
