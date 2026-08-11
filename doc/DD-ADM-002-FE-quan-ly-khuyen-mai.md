# DD-ADM-002-FE — Quản lý khuyến mãi (Frontend, gồm cả trang public /khuyen-mai)

| | |
|---|---|
| **Mã DD** | DD-ADM-002-FE |
| **Loại** | FE — Màn hình admin (list + form) + trang public `/khuyen-mai` |
| **Route** | `/admin/khuyen-mai(/moi\|/[id])`, `/khuyen-mai`, `/khuyen-mai/[slug]` |
| **Version / Ngày** | 1.0 · 2026-08-01 |
| **Truy vết** | `01-db-schema.md` mục 2.2 · `04-admin-crud.md` mục "Khuyến mãi" |
| **Trạng thái** | Draft |

## Liên kết bộ 3
| Tầng | File |
|---|---|
| **FE (file này)** | UI/component/state, kể cả trang public |
| API | `doc/DD-API-002-khuyen-mai-actions.md` |
| BE | `doc/DD-BE-002-khuyen-mai-data.md` |

## 0. Open Question
| # | Câu hỏi | Người chốt | Ảnh hưởng |
|---|---|---|---|
| Q1 | Có cần giới hạn số khuyến mãi `show_on_home` cùng lúc (vd tối đa 3) không? | Chủ dự án | Nếu không giới hạn, `PromotionStrip` phải tự xử lý carousel/scroll khi nhiều |

## 1. Mục tiêu & phạm vi

**Mục tiêu**: Admin tạo/sửa/xoá chương trình khuyến mãi có thời hạn, hiển thị ở 3 nơi (trang chủ, badge
sản phẩm, trang danh sách khuyến mãi) mà không cần sửa code.

**Trong phạm vi**: UI list/form admin, UI trang public `/khuyen-mai`, `PromotionStrip`, badge sản phẩm.

**NGOÀI phạm vi**: Countdown timer thời gian thực; giới hạn số lượt dùng (coupon code); tích hợp mã
giảm giá vào thanh toán (site không có giỏ hàng).

## 2. Người dùng & phân quyền — `SEC`

| Mã | Vai trò | Quyền |
|---|---|---|
| SEC01 | Khách | Chỉ xem `/khuyen-mai`, `/khuyen-mai/[slug]` — chỉ khuyến mãi `active` |
| SEC02 | Admin | Full CRUD, xem cả bản nháp/đã hết hạn |

`requireAdmin()` gọi ở layout `(protected)` (chi tiết action-level xem `DD-API-002-SEC*`).

## 3. Bố cục & thành phần UI — `UI`

### 3.1 List admin
```
┌────────────────────────────────────────────────────┐
│ Khuyến mãi                       [+ Thêm khuyến mãi]│
├────────────┬──────────┬──────────┬──────┬──────────┤
│ Tiêu đề     │ Thời gian │ Vị trí   │ TT   │ ⋮        │
├────────────┼──────────┼──────────┼──────┼──────────┤
│ Mua 5 tặng 1│ Vô hạn   │ 🏠 🛍️    │🟢Đang chạy│ ⋮   │
└────────────┴──────────┴──────────┴──────┴──────────┘
```
| Mã | Thành phần | Ghi chú |
|---|---|---|
| UI01 | Cột "Thời gian" | `startsAt`–`endsAt`, hoặc `Vô hạn` nếu cả 2 null |
| UI02 | Cột "Vị trí" | icon 🏠 nếu `showOnHome`, 🛍️ nếu `showOnProducts` |
| UI03 | Cột "Trạng thái" | tính toán: `🟢 Đang chạy` / `⚪ Chưa bắt đầu` / `⚫ Đã kết thúc` / `📝 Bản nháp` (nếu `!published`) — **không** chỉ hiện `published` thô |

### 3.2 Form
```
Tiêu đề*           [___________]
Text badge         [___________]  (≤60 ký tự, hiện trên card)
Mô tả              [Textarea markdown]
Ảnh                [ImageField]
Link               [___________]  (URL hoặc /path nội bộ)
Thời gian           [Từ: ____] [Đến: ____]  (để trống = vô hạn)
Hiện ở              [x] Trang chủ   [ ] Card/chi tiết sản phẩm
[x] Xuất bản
```
Field map 1-1 sang `DD-API-002-VAL*`.

### 3.3 Server/Client
| File | Loại | Vì sao |
|---|---|---|
| `app/admin/(protected)/khuyen-mai/page.tsx` | RSC | List, không interactivity; gọi `DD-BE-002-DB-admin` |
| `PromotionForm.tsx` | `"use client"` | RHF + `DateRangeField` |
| `components/admin/DateRangeField.tsx` *(mới)* | `"use client"` | 2 input date liên kết validate hiển thị |
| `components/home/PromotionStrip.tsx` *(mới)* | RSC (async) | `await getHomePromotions()` (`DD-BE-002-DB02`), không cần state |
| `app/(public)/khuyen-mai/page.tsx` *(mới)* | RSC (async) | `await getActivePromotions()` (`DD-BE-002-DB01`) |
| `app/(public)/khuyen-mai/[slug]/page.tsx` *(mới)* | RSC (async) | `await getPromotionBySlug()` (`DD-BE-002-DB04`) |

### 3.4 Trạng thái màn hình
| Trạng thái | Hiển thị |
|---|---|
| `/khuyen-mai` rỗng | "Hiện chưa có chương trình khuyến mãi nào." |
| `PromotionStrip` rỗng | Component tự ẩn hoàn toàn (không render section trống) |
| `/khuyen-mai/[slug]` không tồn tại hoặc hết hạn | `notFound()` → 404 |

## 4. Dữ liệu vào/ra — trang nhận gì để render

### 4.1 Props nhận từ server component
| Component | Props | Nguồn |
|---|---|---|
| `PromotionStrip` | `promotions: Promotion[]` | `DD-BE-002-DB02` |
| `app/(public)/khuyen-mai/page.tsx` | list | `DD-BE-002-DB01` |
| `ProductCard`/product detail | `badgePromotions: Promotion[]` | `DD-BE-002-DB03` |

## 5. Validate — hiển thị lỗi (rule đầy đủ xem `DD-API-002-VAL*`)

| Mã tham chiếu | Field | Hiển thị lỗi ở đâu |
|---|---|---|
| VAL01 | `title` | Dưới input "Tiêu đề" |
| VAL02 | `badgeText` | Dưới input "Text badge" |
| VAL05 | `endsAt >= startsAt` | Dưới `DateRangeField`, gắn vào field `endsAt` |

## 6. Hành vi người dùng — sự kiện & điều hướng (luồng server xem `DD-API-002-FLW*`)

| Mã | Sự kiện | Gọi gì | UI phản hồi | Sau khi xong |
|---|---|---|---|---|
| UX01 | Bấm "Lưu" (create/edit) | `createPromotionAction`/`updatePromotionAction` | Nút disable + spinner | Redirect hoặc hiện lỗi field |
| UX02 | Bấm "Xoá" | `DeleteConfirm` → `deletePromotionAction` | `AlertDialog` xác nhận | Toast + list cập nhật |
| UX03 | Chọn ngày trong `DateRangeField` | — | Nếu `endsAt < startsAt` hiện lỗi **ngay khi blur**, không đợi submit | — |

```mermaid
flowchart TD
  A[Submit form khuyến mãi] --> B[gọi action qua useTransition]
  B --> C{action trả lỗi field?}
  C -->|Có| D[form.setError]
  C -->|Không| E[Server đã redirect]
```

## 7. Cache — ảnh hưởng UX (chi tiết xem `DD-BE-002-CAC*`)

| Mã | Nội dung |
|---|---|
| CAC-FE01 | `/khuyen-mai`, `/khuyen-mai/[slug]` static prerender — không cần loading skeleton |
| CAC-FE02 | Sau mutation, server `redirect()` kèm `?created=`/`?updated=`/`?deleted=` → toast đọc query đó |

## 8. Xử lý lỗi — hiển thị (mã lỗi/log xem `DD-API-002-ERR*`)

| Mã tham chiếu | Điều kiện | Hiển thị FE |
|---|---|---|
| ERR01 | `slug` không tồn tại/hết hạn (public) | `notFound()` → 404 |
| ERR02 | DB lỗi khi lưu | Toast `Không lưu được khuyến mãi. Vui lòng thử lại.` |
| ERR03 | `endsAt < startsAt` | Lỗi field (xem mục 5) |

## 9. Ảnh — `UI`

| | |
|---|---|
| Field | `promotions.image_url` nullable |
| Giới hạn | ≤4MB, `image/jpeg\|png\|webp` |
| Không có ảnh | `PromotionStrip`/card hiện nền màu brand + `badgeText`, không hiện ảnh vỡ |

## 10. SEO — `SEO`

| Mã | Nội dung |
|---|---|
| SEO01 | `/khuyen-mai` title `"Khuyến mãi"`, description `"Cập nhật các chương trình ưu đãi, khuyến mãi đang áp dụng tại hệ thống cửa hàng."` |
| SEO04 | JSON-LD: `ItemList` chứa `Offer` mỗi khuyến mãi — chi tiết builder xem `DD-BE-002` |
| SEO05 | Vào `sitemap.ts`: `/khuyen-mai` (priority 0.8, weekly) + slug active |
| SEO06 | Breadcrumb: Trang chủ / Khuyến mãi / `<title>` |
| SEO07 | Đúng 1 `<h1>` |

## 11. PII & bảo mật dữ liệu — Không áp dụng

## 12. Phi chức năng — `NFR`

| Mã | Tiêu chí | Ngưỡng |
|---|---|---|
| NFR01 | TTFB `/khuyen-mai` (cache hit) | < 800ms p95 |
| NFR06 | Ngôn ngữ | 100% tiếng Việt, kể cả trạng thái tính toán trong list admin |

## 13. Tác động tới phần khác

| Bị ảnh hưởng | Ảnh hưởng gì |
|---|---|
| Trang chủ `app/(public)/page.tsx` | Thêm `<PromotionStrip />` vào layout section |
| `ProductCard.tsx`, product detail | Hiện badge nếu có khuyến mãi `showOnProducts` khớp |
| `app/(public)/layout.tsx` (Header nav?) | Cân nhắc thêm link "Khuyến mãi" vào nav — **quyết định UI, không bắt buộc trong DD này** |

## 14. Rủi ro đã biết liên quan màn này

| # | Rủi ro | Xử lý |
|---|---|---|
| 28 | `CURRENT_DATE` + cache trễ tối đa 1h | Chấp nhận, ghi ở BE DD |

## 15. Phụ thuộc / chặn

- [ ] `components/admin/DateRangeField.tsx` chưa có — tạo mới trong lúc code màn này
- [ ] Cần `DD-API-002` và `DD-BE-002` xong trước
