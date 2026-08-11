# DD-<VÙNG>-<NNN>-FE — <Tên màn hình> (Frontend)

| | |
|---|---|
| **Mã DD** | DD-<VÙNG>-<NNN>-FE |
| **Loại** | FE — Trang public / Màn hình admin (list / form / detail). Chỉ UI/component/state. |
| **Route** | `/duong-dan` (ghi rõ nếu là route group `(public)` / `(protected)`) |
| **Version** | 1.0 |
| **Ngày** | YYYY-MM-DD |
| **Người viết** | |
| **Truy vết** | Plan: `.claude/plans/demo-tea-admin/<file>.md` mục `<X>` · PROGRESS bước `<N>` |
| **Trạng thái** | Draft / Reviewed / Approved |

## Liên kết bộ 3 *(bắt buộc)*
| Tầng | File |
|---|---|
| **FE (file này)** | Chỉ UI/component/state/responsive. **Không** lặp bảng validate hay luồng server |
| API | `doc/DD-API-<NNN>-<ten>.md` — validate (`VAL`), luồng (`FLW`), lỗi (`ERR`), bảo mật (`SEC`) |
| BE | `doc/DD-BE-<NNN>-<ten>.md` — query/cache (`DB`, `CAC`) |

## Lịch sử sửa đổi
| Ver | Ngày | Người | Nội dung |
|---|---|---|---|
| 1.0 | | | Tạo mới |

## 0. Open Question (chặn implement)
| # | Câu hỏi | Người chốt | Ảnh hưởng nếu chưa chốt |
|---|---|---|---|
| Q1 | | | |

*(Không có thì ghi "Không có".)*

## 1. Mục tiêu & phạm vi

**Mục tiêu**: <1–3 câu, nói người dùng làm được gì sau khi có màn này>

**Trong phạm vi**
-

**NGOÀI phạm vi** *(bắt buộc — chặn scope creep và chặn test case đi lạc)*
-

## 2. Người dùng & phân quyền — `SEC`

| Mã | Vai trò | Quyền | Hành vi khi không đủ quyền |
|---|---|---|---|
| SEC01 | Khách (chưa login) | | |
| SEC02 | Admin | | |

- `proxy.ts` có chặn route này? Có / Không — matcher: `<...>`
- `requireAdmin()` gọi ở: `<layout nào>` + `<action nào>`
- Metadata `robots`: `index: false` nếu là màn admin

## 3. Bố cục & thành phần UI — `UI`

**Tham chiếu mock**: `design/<file>.html` *(nếu có)*

```
┌─ Layout (ASCII hoặc mô tả grid) ─────────────┐
│                                              │
└──────────────────────────────────────────────┘
```

### 3.1 Bảng thành phần
| Mã | Thành phần | Loại | Nguồn dữ liệu | Bắt buộc | Giá trị mặc định | Trạng thái disabled | Ghi chú |
|---|---|---|---|---|---|---|---|
| UI01 | | Input / Select / Textarea / Switch / Button / Table / Accordion | | | | | |

### 3.2 Server / Client component
| File | RSC hay `"use client"` | Vì sao | Props nhận vào |
|---|---|---|---|
| | | | |

> Nếu cần cả data lẫn interactivity → **bắt buộc** tách `X.tsx` (async server) + `XClient.tsx`.
> Không được để client component import `lib/queries`/`lib/db`.

### 3.3 Component tái sử dụng
| Component có sẵn | Đường dẫn | Dùng cho |
|---|---|---|
| | `components/shared/` hoặc `components/admin/` | |

> Cần component shadcn chưa có → ghi lệnh `npx shadcn add <name>`. Không tự viết lại.

### 3.4 Responsive
| Breakpoint | Bố cục |
|---|---|
| < 640px (mobile — ưu tiên) | |
| 640–1024px | |
| > 1024px | |

### 3.5 Trạng thái màn hình
| Trạng thái | Hiển thị gì |
|---|---|
| Loading | |
| Rỗng (không có dữ liệu) | *(text tiếng Việt cụ thể)* |
| Lỗi tải dữ liệu | |
| Không tìm thấy (404) | |

## 4. Dữ liệu vào / ra — trang nhận gì để render

> Query đọc chi tiết (SQL/JOIN/cache) thuộc `DD-BE-<NNN>` — mục này chỉ ghi contract mà **page/component
> FE nhận được**, để biết cần props/type gì.

### 4.1 `params` / `searchParams` *(Next 16: là `Promise`, phải `await`)*
| Tên | Kiểu | Bắt buộc | Mặc định | Giá trị hợp lệ | Xử lý khi sai |
|---|---|---|---|---|---|
| | | | | | |

### 4.2 Props nhận từ server component
| Component | Props | Kiểu (từ `types/*.ts`) | Nguồn (hàm BE nào) |
|---|---|---|---|
| | | | xem `DD-BE-<NNN>-DB0x` |

### 4.3 Phân trang / lọc (phần hiển thị)
- PAGE_SIZE hiển thị: `<số cụ thể>` *(logic cắt trang thật ở BE nếu dùng LIMIT/OFFSET)*
- Lọc qua `searchParams` (không dùng client state)

## 5. Validate — hiển thị lỗi (chi tiết rule xem `DD-API-<NNN>-VAL*`)

| Mã | Field | Hiển thị lỗi ở đâu trên UI | Màu/style | `role` |
|---|---|---|---|---|
| *(tham chiếu)* VAL01 | | Dưới input tương ứng | `text-destructive` | `role="alert"` |

- Form dùng RHF + `zodResolver` với schema từ `lib/validations/<entity>.ts` (schema **định nghĩa** ở
  API DD, FE chỉ import dùng lại — không định nghĩa lại rule)
- Toast lỗi chung (không gắn field cụ thể) dùng `sonner`

## 6. Hành vi người dùng — sự kiện & điều hướng (luồng server chi tiết xem `DD-API-<NNN>-FLW*`)

| Mã | Sự kiện người dùng | Gọi gì | UI phản hồi trong lúc chờ | Sau khi xong |
|---|---|---|---|---|
| UX01 | Bấm "Lưu" | `action` (Server Action tại `DD-API-<NNN>`) qua `useTransition` | Nút disable + spinner | Redirect (server làm) hoặc hiện lỗi field |
| UX02 | Bấm "Xoá" | `DeleteConfirm` → action | `AlertDialog` xác nhận trước | Toast + refresh list |

```mermaid
flowchart TD
  A[Người dùng bấm Lưu] --> B[disable nút, gọi action]
  B --> C{action trả về lỗi field?}
  C -->|Có| D[form.setError, bật lại nút]
  C -->|Không, đã redirect| E[Server đã điều hướng]
```

### 6.1 Slug *(nếu có — hiển thị UI, logic sinh slug xem BE)*
- `SlugField` auto-fill từ field nào, dừng khi user tự sửa
- Đổi slug record đã tồn tại → cảnh báo UI: `Đổi slug sẽ làm hỏng link cũ đã được index`

## 7. Cache — ảnh hưởng tới UX loading (chi tiết tag/revalidate xem `DD-BE-<NNN>-CAC*`)

| Mã | Nội dung |
|---|---|
| CAC-FE01 | Route này là **static** (prerender) / **dynamic** (đọc `searchParams`) → ảnh hưởng có cần loading skeleton không |
| CAC-FE02 | Sau mutation, trang list cần refresh bằng gì: `redirect()` (server tự làm) hay `router.refresh()` |

## 8. Xử lý lỗi — hiển thị cho người dùng (mã lỗi + log xem `DD-API-<NNN>-ERR*`)

| Mã | Điều kiện (tham chiếu ERR ở API) | Hiển thị trên FE |
|---|---|---|
| *(tham chiếu)* ERR01 | Không tìm thấy record | `notFound()` → trang 404 brand-styled |
| *(tham chiếu)* ERR02 | DB lỗi | Toast `sonner` với message từ `ActionState.message` |

## 9. Ảnh — `UI`

| Nội dung | Giá trị |
|---|---|
| Field | `image_url` / `cover_image_url` (nullable) |
| Upload qua | `components/admin/ImageField.tsx` → `POST /api/admin/upload` |
| Giới hạn | ≤ **4MB** (Netlify function payload ~4.5MB hiệu dụng), mime `image/jpeg\|png\|webp` |
| Hiển thị | `next/image` với `src={imageUrl(key)}` → `/api/media/<key>` |
| Khi không có ảnh | *(placeholder cụ thể, vd `MiniCup` / khối `bg-brand-cream-dark`)* |

*(Không có ảnh → ghi "Không áp dụng".)*

## 10. SEO — `SEO` *(bắt buộc cho trang public)*

| Mã | Nội dung | Giá trị |
|---|---|---|
| SEO01 | `title` *(không kèm tên brand — template root tự thêm)* | |
| SEO02 | `description` *(nguyên văn, sinh từ `BRAND` + số liệu thật)* | |
| SEO03 | `path` cho canonical | |
| SEO04 | JSON-LD schema | |
| SEO05 | Vào `app/sitemap.ts`? | Có / Không + `changeFrequency` + `priority` |
| SEO06 | Breadcrumb | `PageHero` / `Breadcrumb` — BreadcrumbList tự sinh |
| SEO07 | Heading | đúng 1 `<h1>`; `SectionHeader` → `<h2>`; card → `<h3>` |

*(Màn admin → ghi "Không index: `robots: { index: false, follow: false }`".)*

## 11. PII & bảo mật dữ liệu

| Field | Là PII? | Được log? | Vào sitemap? |
|---|---|---|---|
| | | **Không** | **Không** |

## 12. Phi chức năng — `NFR`

| Mã | Tiêu chí | Ngưỡng cụ thể |
|---|---|---|
| NFR01 | TTFB (cache hit) | < 800ms p95 |
| NFR02 | Cold start Neon (request đầu sau 5 phút idle) | 300–900ms — chấp nhận |
| NFR03 | Số query DB / lần render | `<số>` — không N+1 |
| NFR04 | A11y | keyboard tới được mọi control; `aria-*` cho dropdown/dialog; `role="alert"` cho lỗi |
| NFR05 | `prefers-reduced-motion` | animation tắt được, nội dung vẫn hiện đủ |
| NFR06 | Ngôn ngữ | 100% text UI tiếng Việt, kể cả message lỗi |

## 13. Tác động tới phần khác

| Bị ảnh hưởng | Ảnh hưởng gì | Cần sửa gì |
|---|---|---|
| | | |

## 14. Rủi ro đã biết liên quan màn này

Trích từ `.claude/plans/demo-tea-admin/08-rui-ro-va-follow-up.md` Phần A:
| # | Rủi ro | Cách xử lý trong màn này |
|---|---|---|
| | | |

## 15. Phụ thuộc / chặn

- [ ] Cần người dùng cung cấp: `<...>`
- [ ] Cần màn/API khác xong trước: `<...>`
