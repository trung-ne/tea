---
name: detail-design
description: Use when writing or reviewing a Detail Design document (thiết kế chi tiết / DD) for the Oolong Gia Gia project — before implementing any screen, page, Server Action, Route Handler, or table change. Triggers on "detail design", "thiết kế chi tiết", "DD", "spec", "đặc tả", "thiết kế màn hình", "thiết kế API", "viết tài liệu thiết kế", "review thiết kế", or when the user asks to design something before coding.
---

# Detail Design (Thiết kế chi tiết) — Oolong Gia Gia

Tài liệu DD là **hợp đồng giữa thiết kế và code**: code phải khớp DD, test case phải truy vết được về
DD. Skill này đặt chuẩn cho việc viết DD; skill `test-case` dùng DD làm input.

## Nguyên tắc số 1: mọi dòng trong DD phải TESTABLE

Đây là tiêu chí phân biệt DD tốt và DD vô dụng. Nếu một câu không thể viết được test case từ nó thì
câu đó chưa phải spec.

| ❌ Không được viết | ✅ Phải viết |
|---|---|
| "Validate hợp lý" | "`phone`: bắt buộc, 9–20 ký tự, chỉ nhận `[0-9+()\s.-]`, lỗi: `Số điện thoại không hợp lệ`" |
| "Hiển thị nhanh" | "TTFB < 800ms ở p95 khi cache hit; cold start Neon có thể tới 900ms cho request đầu sau 5 phút idle" |
| "Xử lý lỗi" | Bảng error case: điều kiện → HTTP status → message tiếng Việt → log level |
| "Danh sách sản phẩm" | "PAGE_SIZE = 8, sắp xếp `sort_order ASC, id ASC`, filter `published = true AND deleted_at IS NULL`" |
| "Chỉ admin xem được" | "`requireAdmin()` ở đầu action; chưa login → redirect `/admin/login?next=<path>`" |
| "Ảnh sản phẩm" | "`image_url` nullable; upload ≤4MB, mime `image/jpeg\|png\|webp`; không có ảnh → render `MiniCup` placeholder" |

**Quy tắc: không để `TBD` mà không có người chịu trách nhiệm + hạn.** Viết
`TBD(người dùng chốt hex màu — chặn Bước 0)` chứ không viết `TBD`.

## Bắt buộc: mỗi màn hình/tính năng = 3 file DD (FE / API / BE)

Không gộp chung 1 file "vừa UI vừa Server Action vừa query" nữa. Mỗi màn hình/tính năng có **CRUD hoặc
luồng xử lý riêng** phải tách thành đúng 3 file, mỗi file 1 tầng, mỗi tầng 1 người có thể đọc mà không
cần đọc 2 file kia để hiểu tầng của mình:

| Tầng | Trả lời câu hỏi | Template | Vùng mã |
|---|---|---|---|
| **FE** | Người dùng thấy gì, bấm gì, component nào render | `templates/screen.md` — **chỉ giữ phần UI/component/state/responsive**, KHÔNG lặp lại bảng validate hay luồng server (trỏ sang file API bằng mã) | `DD-<PUB\|ADM>-<NNN>-FE-<ten>.md` |
| **API** | Server Action/Route Handler nhận gì, trả gì, validate gì, luồng xử lý, bảo mật | `templates/api.md` | `DD-API-<NNN>-<ten>.md` |
| **BE** | Query nào chạy, SQL/Drizzle logic gì, cache tag nào, ràng buộc nghiệp vụ ở tầng data | `templates/be.md` | `DD-BE-<NNN>-<ten>.md` |

Ngoại lệ — **chỉ 2 trường hợp không cần bộ 3**:
1. Thay đổi schema thuần tuý không gắn với 1 màn hình cụ thể (thêm cột dùng chung nhiều nơi) →
   1 file `templates/data.md`, vùng `DD-DATA-<NNN>`. Đây là schema **gốc**, các BE DD của từng màn hình
   phải trỏ ngược về nó cho phần cấu trúc bảng, không lặp lại.
2. Việc quá nhỏ (sửa 1 dòng, đổi text, đổi 1 màu) — không cần DD nào cả.

Lưu vào `doc/`. Ví dụ bộ 3 cho màn "Quản lý sản phẩm":
```
doc/DD-ADM-001-FE-quan-ly-san-pham.md
doc/DD-API-001-san-pham-actions.md
doc/DD-BE-001-san-pham-data.md
```
3 file này **cùng 1 số `NNN`** khi cùng thuộc 1 màn hình/tính năng — dễ tìm theo bộ.

**Trước khi viết DD mới**: `grep -rl "<tên entity/màn hình>" doc/` — có thể đã có bộ 3, đọc và cập nhật
(bump version cả 3) thay vì tạo trùng. Bộ mẫu tham khảo sẵn có, dùng làm format chuẩn:
- `doc/DD-ADM-001-FE-quan-ly-san-pham.md` + `doc/DD-API-001-san-pham-actions.md` +
  `doc/DD-BE-001-san-pham-data.md` — mẫu đầy đủ, có form mảng lồng (`VariantRepeater`)
- `doc/DD-ADM-002-FE-quan-ly-khuyen-mai.md` + `doc/DD-API-002-khuyen-mai-actions.md` +
  `doc/DD-BE-002-khuyen-mai-data.md` — mẫu có revalidate lan nhiều route
- `doc/DD-DATA-001-schema-tong-the.md` — mẫu schema gốc dùng chung

## Quy ước mã DD

```
DD-<vùng>-<số 3 chữ số>[-FE|API|BE]   vùng: PUB (public) | ADM (admin) | API | BE | DATA | INFRA
Mục trong DD:  <mã DD>-<loại><số>      loại: UI | VAL | ERR | FLW | DB | SEC | CAC | SEO | NFR
Ví dụ:         DD-ADM-005-FE-UI03      → thành phần UI số 3 của FE màn quản lý tin tức
               DD-API-005-VAL02        → rule validate số 2 của API tương ứng
               DD-BE-005-DB01          → query số 1 của BE tương ứng
```
3 file cùng `NNN` (`005` ở ví dụ trên) là 1 bộ của cùng 1 màn hình. Mã mục là thứ test case truy vết
tới. **Mọi rule validate, mọi error case, mọi bước xử lý đều phải có mã** — nếu không thì không thể
lập traceability matrix.

### Cách 3 file tham chiếu chéo nhau (bắt buộc, tránh trùng lặp)

- **FE không lặp lại bảng validate** — chỉ ghi "xem `DD-API-<NNN>-VAL*`" và mô tả validate **hiển thị
  ra sao** (màu, vị trí, `role="alert"`).
- **FE không lặp lại luồng server** — chỉ mô tả sự kiện người dùng (submit, click) rồi trỏ "xem
  `DD-API-<NNN>-FLW*`".
- **API không lặp lại cấu trúc bảng** — chỉ ghi field nào map cột nào, trỏ "xem `DD-BE-<NNN>-DB*`" hoặc
  `DD-DATA-<NNN>` cho định nghĩa bảng gốc.
- **BE không lặp lại HTTP contract** — chỉ mô tả query/mutation, cache, ràng buộc dữ liệu; request/response
  shape thuộc về API DD.
- Mỗi file có mục "Liên kết" ở đầu, liệt kê 2 file còn lại trong bộ.

## Quy trình viết DD (làm đúng thứ tự)

1. **Đọc input bắt buộc** — không đọc thì DD sẽ lệch kiến trúc:
   - `.claude/plans/demo-tea-admin/` file tương ứng (schema / auth / CRUD / form / SEO)
   - `CLAUDE.md` mục "8 quy tắc BẤT BIẾN"
   - `08-rui-ro-va-follow-up.md` — có thể vấn đề bạn đang thiết kế đã được quyết định rồi
   - Code hiện có của thứ liên quan (đừng thiết kế lại cái đã có)
2. **Xác định phạm vi**: liệt kê rõ *trong phạm vi* / *ngoài phạm vi*. Mục "ngoài phạm vi" quan trọng
   ngang mục "trong phạm vi" — nó chặn scope creep và chặn test case đi lạc.
3. **Truy vết ngược**: mỗi màn hình/API phải chỉ ra nó thoả yêu cầu nào (mục nào trong plan / bước nào
   trong `PROGRESS.md`).
4. **Điền template đầy đủ**. Mục nào không áp dụng thì ghi `Không áp dụng — <lý do>`, **không xoá mục**
   (xoá thì người review không biết bạn đã cân nhắc hay đã quên).
5. **Tự review bằng checklist** ở cuối skill này.
6. **Liệt kê Open Question** ở đầu tài liệu, không vùi ở cuối.
7. **Ghi vào `PROGRESS.md`** rằng DD đã viết.

## Bắt buộc có cho dự án này (thiếu là DD không đạt)

Đây là các mục mà kiến trúc Oolong Gia Gia bắt buộc phải đặc tả — DD thiếu chúng sẽ dẫn tới code sai:

| Mục | Nội dung phải ghi rõ |
|---|---|
| **Server vs Client** | Component nào là RSC, component nào `"use client"`, và **vì sao**. Nếu cần cả data + interactivity → chỉ rõ tách 2 file `X.tsx` / `XClient.tsx` |
| **Cache & revalidation** | Query dùng cache tag nào; mutation gọi hàm `revalidate*()` nào trong `lib/cache.ts`; route nào là static/dynamic. **Đây là mục dễ quên nhất và là bug #1 của dự án** |
| **Phân quyền** | `requireAdmin()` ở đâu; `proxy.ts` có chặn không; hành vi khi chưa login |
| **Soft delete** | Query có `deleted_at IS NULL` chưa; "xoá" là UPDATE hay DELETE |
| **Slug** | Sinh từ field nào; xử lý trùng (`-2`, `-3`); cảnh báo khi đổi slug của record đã tồn tại |
| **PII** | Field nào là PII; có log không (**không được**); có vào sitemap không (**không được**) |
| **SEO** | `buildMetadata` với title/description cụ thể; JSON-LD schema nào; có vào `sitemap.ts` không |
| **Ảnh** | Có `ImageField` không; giới hạn 4MB / mime; placeholder khi thiếu ảnh |
| **Netlify Forms** | Nếu là form khách: liệt kê **cả 6 chỗ** phải sửa (xem skill `lead-form`) |
| **params/searchParams** | Ghi rõ là `Promise` và phải `await` (Next 16) |

## Đặc tả validate — format bắt buộc

Bảng validate là phần được test nhiều nhất, nên phải đủ 7 cột:

| Mã | Field | Bắt buộc | Kiểu / độ dài | Rule | Message (tiếng Việt) | Enforce ở đâu |
|---|---|---|---|---|---|---|
| VAL01 | `title` | Có | string, 5–250 | trim trước khi đếm | `Tiêu đề tối thiểu 5 ký tự` | client + server |
| VAL02 | `slug` | Không | string, ≤160 | `^[a-z0-9-]*$`; rỗng → sinh từ `title` | `Slug chỉ gồm chữ thường, số và dấu gạch ngang` | client + server |

**Cột "Enforce ở đâu" là bắt buộc**: quy tắc #5 của dự án là server **luôn** validate lại. DD ghi
`client only` là sai thiết kế, người review phải bắt.

Ghi rõ **thứ tự** validate khi có nhiều rule (fail-fast hay gom hết lỗi) — ảnh hưởng trực tiếp tới
expected result của test case.

## Đặc tả luồng xử lý

Dùng bước có số + mã (`FLW01`, `FLW02`…) để test case tham chiếu được. Với luồng có nhánh, dùng
mermaid `flowchart` hoặc `sequenceDiagram`. Ghi rõ:
- Điểm nào có thể fail và fail thì đi đâu
- Thao tác nào là **atomic** và thao tác nào **không** (nhắc lại: driver Neon HTTP **không có
  `db.transaction()`**, chỉ có `db.batch()`)
- Thao tác nào **idempotent** (vd insert lead theo `submission_id`)
- Thứ tự bắt buộc (vd: ghi DB **trước** khi POST Netlify; `revalidate*()` **trước** `redirect()`)

## Checklist review DD (tự chấm trước khi giao)

**Đầy đủ**
- [ ] Có mã DD, version, ngày, truy vết tới yêu cầu/plan
- [ ] Có mục "Ngoài phạm vi"
- [ ] Mọi mục của template đều có nội dung hoặc `Không áp dụng — <lý do>`
- [ ] Mọi rule validate / error case / bước luồng đều có mã

**Testable**
- [ ] Không còn từ mơ hồ: "hợp lý", "nhanh", "đẹp", "phù hợp", "tối ưu", "đầy đủ"
- [ ] Mọi field có: bắt buộc?/kiểu/độ dài/giá trị mặc định/message lỗi
- [ ] Mọi số đều cụ thể (page size, giới hạn, timeout, retry) — không "khoảng", không "vài"
- [ ] Có ít nhất 1 giá trị biên cho mỗi field có giới hạn (để test BVA làm được)
- [ ] Message lỗi viết **nguyên văn tiếng Việt** như sẽ hiện trên UI

**Khớp kiến trúc**
- [ ] Có mục cache/revalidation, và hàm `revalidate*()` được gọi tên cụ thể
- [ ] Có mục phân quyền, `requireAdmin()` được nêu
- [ ] Query có nêu `published` + `deleted_at IS NULL`
- [ ] Không thiết kế cái gì trái với `08-rui-ro-va-follow-up.md` Phần C ("đã cân nhắc, không làm")
- [ ] Không thiết kế page/component import `lib/db` trực tiếp
- [ ] `params`/`searchParams` được ghi là `Promise`

**Bộ 3 FE/API/BE nhất quán** *(chỉ áp dụng khi đang viết bộ 3 cho 1 màn hình)*
- [ ] Cả 3 file dùng cùng số `NNN`
- [ ] FE không lặp bảng validate/luồng server — chỉ trỏ mã sang API
- [ ] API không lặp cấu trúc bảng — chỉ trỏ mã sang BE/DATA
- [ ] BE không lặp request/response HTTP — đó là việc của API
- [ ] Mỗi file có mục "Liên kết" trỏ đúng 2 file còn lại
- [ ] Tên field ở FE (label tiếng Việt) map đúng 1-1 với tên field ở API (`camelCase`) map đúng 1-1
      với tên cột ở BE (`snake_case`) — không để 3 tầng dùng 3 tên khác nhau cho cùng 1 dữ liệu

**Rủi ro**
- [ ] Có mục Open Question ở đầu, mỗi câu có người chịu trách nhiệm
- [ ] Có nêu case lỗi/biên đã biết từ `08-rui-ro-va-follow-up.md` Phần A liên quan tới màn này
- [ ] Có nêu tác động tới màn/route khác (vd đổi danh mục → Header/Footer mọi trang)

## Khi review DD của người khác

Đọc theo thứ tự này, dừng ngay khi thấy vấn đề chặn:
1. **Ngoài phạm vi** — có mục này không? Không có thì DD chưa đủ chín.
2. **Bảng validate** — có cột "Enforce ở đâu"? Có `client only` nào không?
3. **Cache/revalidation** — có nêu tên hàm cụ thể không?
4. **Phân quyền** — `requireAdmin()` có được nêu?
5. **Error case** — có case DB down / mất mạng / không tìm thấy record?
6. Quét từ mơ hồ: `grep -nE "hợp lý|phù hợp|nhanh|đẹp|tối ưu|đầy đủ|nếu cần|có thể" <file>`

Nhận xét phải chỉ ra **mục nào, sai gì, sửa thành gì** — không nhận xét chung ("cần chi tiết hơn").
