---
name: code-from-dd
description: Use this BEFORE and WHILE writing implementation code for any screen, Server Action, Route Handler, or query covered by a Detail Design in Oolong Gia Gia — it loads the matching FE/API/BE DD trio and test case, then enforces that code matches every mã mục exactly. Triggers on "code màn hình", "code sản phẩm/khuyến mãi/tin tức...", "implement DD", "viết code theo DD", "bắt đầu code", or whenever admin-crud-entity/db-schema-change/lead-form/seo-metadata is about to produce actual code for a feature that has doc/DD files.
---

# Code từ Detail Design — Oolong Gia Gia

Skill này là **cầu nối bắt buộc giữa tài liệu và code**. Không skill nào khác (kể cả
`admin-crud-entity`, `db-schema-change`, `lead-form`, `seo-metadata`) được phép viết code implementation
cho 1 tính năng đã có DD mà bỏ qua bước này.

## Nguyên tắc: KHÔNG code khi chưa xác định xong bộ tài liệu

```
doc/ (DD: FE + API + BE, hoặc DATA cho schema)  +  test-case/ (TC)  +  .claude/plans/demo-tea-admin/
                              ↓
                         code khớp TỪNG MÃ MỤC
                              ↓
                    chạy lại TC, đối chiếu ma trận truy vết
```

## Bước 1 — Xác định bộ tài liệu trước khi gõ dòng code đầu tiên

```bash
grep -rl "<tên entity/màn hình>" doc/ test-case/
```

| Kết quả | Việc phải làm |
|---|---|
| Có đủ **FE + API + BE** (hoặc **DATA**) | Đọc **cả 3** (hoặc cả DATA), không đọc 1 file rồi đoán 2 file kia |
| Thiếu 1 trong 3 | Dừng lại, gọi skill `detail-design` viết file thiếu — **không** code dựa trên 2/3 tài liệu |
| Không có DD nào, và việc đủ lớn (màn mới/API mới/đổi schema/đổi luồng/đổi phân quyền) | Dừng lại, gọi skill `detail-design` viết bộ 3 trước |
| Không có DD, việc quá nhỏ (sửa 1 dòng, đổi text) | Không cần DD, code thẳng nhưng vẫn chạy `pre-commit-check` cuối cùng |
| Có TC ở `test-case/` cho tính năng này | Đọc trước — TC cho biết chính xác giá trị biên, case bảo mật, case cache phải test lại sau khi code |

Bộ tài liệu hiện có trong dự án (cập nhật khi thêm mới):

| Tính năng | FE | API | BE | TC |
|---|---|---|---|---|
| Schema tổng thể | — | — | `DD-DATA-001` | `TC-DATA-001` |
| Sản phẩm + variant | `DD-ADM-001-FE` | `DD-API-001` | `DD-BE-001` | `TC-ADM-001` |
| Khuyến mãi | `DD-ADM-002-FE` | `DD-API-002` | `DD-BE-002` | `TC-ADM-002` |

## Bước 2 — Map mã mục DD sang vị trí code TRƯỚC khi viết

Lập bảng này trong đầu (hoặc nháp) trước khi mở editor — nó là "hợp đồng" xác định code sẽ nằm ở đâu:

| Mã trong DD | Thuộc file nào | Code tương ứng nằm ở |
|---|---|---|
| `UI*` (FE) | `DD-<x>-FE` | Component `.tsx`, JSX |
| `VAL*` (API) | `DD-API-<NNN>` | `lib/validations/<entity>.ts` |
| `FLW*` (API) | `DD-API-<NNN>` | `app/admin/(protected)/<x>/actions.ts` |
| `SEC*` (API) | `DD-API-<NNN>` | Dòng `requireAdmin()`, kiểm tra trong action |
| `ERR*` (API) | `DD-API-<NNN>` | Nhánh `catch`/`if (!parsed.success)` trong action |
| `DB*` (BE) | `DD-BE-<NNN>` | `lib/queries/<x>.ts`, `lib/queries/admin/<x>.ts` |
| `CAC*` (BE) | `DD-BE-<NNN>` | `lib/cache.ts` — hàm `revalidateXxx()` |
| `SEO*` (FE hoặc BE builder) | tuỳ file | `buildMetadata()`, `lib/seo/schema.ts` |

Nếu 1 đoạn code sắp viết **không map được vào mã nào** → hoặc DD thiếu (bổ sung DD trước), hoặc code
đang làm việc ngoài phạm vi DD (kiểm lại mục "Ngoài phạm vi" — có thể đang scope creep).

## Bước 3 — Viết code, đối chiếu liên tục

Khi viết mỗi phần, mở đúng file DD tầng đó cạnh code:

- **Viết component/UI** → mở `DD-<x>-FE`, copy chính xác: label tiếng Việt, thứ tự field, placeholder,
  breakpoint responsive, trạng thái loading/rỗng/lỗi.
- **Viết zod schema / Server Action** → mở `DD-API-<NNN>`, copy chính xác: field name, kiểu, min/max,
  message lỗi (**nguyên văn tiếng Việt** — không diễn giải lại), thứ tự bước `FLW`.
- **Viết query/mutation/cache** → mở `DD-BE-<NNN>`, copy chính xác: điều kiện `WHERE`, tên hàm
  `revalidateXxx()` và **toàn bộ danh sách `revalidatePath`** (đây là chỗ dễ thiếu dòng nhất — xem
  `DD-BE-002-CAC01` làm ví dụ có 6 dòng).

**Không tự ý "cải tiến" so với DD khi đang code.** Nếu thấy DD sai/lỗi thời/thiếu case:
1. Dừng code.
2. Sửa DD trước (bump version, ghi vào "Lịch sử sửa đổi").
3. Nói cho người dùng biết đã sửa gì, vì sao.
4. Code tiếp theo DD đã sửa.

Không được để code và DD nói 2 chuyện khác nhau — đó là lý do cả dự án dùng DD làm nguồn sự thật.

## Bước 4 — Sau khi code xong 1 tính năng: chạy lại TC

- Mở `TC-<x>` tương ứng, chạy từng case theo `Steps`, điền `Actual` + `Status`.
- Cập nhật **ma trận truy vết** ở cuối TC — không được còn dòng `❌`.
- Case `Fail` → sửa code (hoặc sửa TC nếu TC sai — hiếm, phải giải thích rõ vì sao).
- Nếu phát hiện gotcha mới trong lúc test → thêm vào `08-rui-ro-va-follow-up.md`, không chỉ sửa code
  âm thầm.

## Bước 5 — Trước khi báo hoàn thành

Chạy skill `pre-commit-check` như bình thường — nó đã có bước "đối chiếu DD" ở mục 5, skill này chỉ là
bước **chuẩn bị trước khi code** để không phải quay lại sửa nhiều.

## Ví dụ cụ thể: bắt đầu code màn "Quản lý khuyến mãi"

1. `grep -rl "khuyến mãi" doc/ test-case/` → thấy đủ `DD-ADM-002-FE`, `DD-API-002`, `DD-BE-002`,
   `TC-ADM-002`.
2. Đọc cả 4 file.
3. Map: `VAL01-06` → `lib/validations/promotion.ts`; `FLW01-06` → `actions.ts`; `DB01-05` + `DB10-12`
   → `lib/queries/promotions.ts` + `lib/queries/admin/promotions.ts`; `CAC01` (hàm `revalidatePromotions`
   6 dòng) → `lib/cache.ts`; `UI01-03` → component list; form fields → `PromotionForm.tsx`.
4. Viết `lib/db/schema.ts` phần `promotions` (nếu DD-DATA-001 chưa migrate) → **không**, việc đó thuộc
   `DD-DATA-001`, đã xong ở Bước 2 của `PROGRESS.md`. Bắt đầu từ `lib/validations/promotion.ts`.
5. Viết xong `revalidatePromotions()` → đếm lại: đúng 6 `revalidatePath` + 1 `revalidateTag` như
   `DD-BE-002-CAC01`, không thiếu dòng nào.
6. Chạy `TC-ADM-002`, đặc biệt nhóm 2.5 "Cache — nhóm quan trọng nhất" (case -40, -41, -42).
7. `pre-commit-check`.

## Khi KHÔNG có DD (việc nhỏ)

Sửa 1 dòng text, đổi 1 màu, sửa lỗi chính tả — không cần dừng lại tìm DD. Nhưng nếu trong lúc sửa phát
hiện việc thực ra lớn hơn tưởng (đổi cả luồng, đổi field DB) → dừng, quay lại Bước 1.
