# DD-<VÙNG>-<NNN> — <Tên màn hình>

| | |
|---|---|
| **Mã DD** | DD-<VÙNG>-<NNN> |
| **Loại** | Trang public / Màn hình admin (list / form / detail) |
| **Route** | `/duong-dan` (ghi rõ nếu là route group `(public)` / `(protected)`) |
| **Version** | 1.0 |
| **Ngày** | YYYY-MM-DD |
| **Người viết** | |
| **Truy vết** | Plan: `.claude/plans/demo-tea-admin/<file>.md` mục `<X>` · PROGRESS bước `<N>` |
| **Trạng thái** | Draft / Reviewed / Approved |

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

## 4. Dữ liệu vào / ra — `FLW`

### 4.1 `params` / `searchParams` *(Next 16: là `Promise`, phải `await`)*
| Tên | Kiểu | Bắt buộc | Mặc định | Giá trị hợp lệ | Xử lý khi sai |
|---|---|---|---|---|---|
| | | | | | |

### 4.2 Query đọc dữ liệu — `DB`
| Mã | Hàm | File | Bảng / JOIN | Điều kiện WHERE | ORDER BY | LIMIT | Cache tag | revalidate |
|---|---|---|---|---|---|---|---|---|
| DB01 | | `lib/queries/*.ts` | | `published = true AND deleted_at IS NULL` | | | | 3600 |

> Query public **luôn** có `published = true` + `deleted_at IS NULL`.
> List query **luôn JOIN sẵn** tên quan hệ (tránh N+1 — mỗi query Neon HTTP là 1 round-trip).

### 4.3 Phân trang / lọc
- PAGE_SIZE = `<số cụ thể>`
- Lọc qua `searchParams` (không dùng client state)
- Cắt trang ở JS hay LIMIT/OFFSET? → `<chọn + lý do>`

## 5. Validate — `VAL`

| Mã | Field | Bắt buộc | Kiểu / độ dài | Rule | Message (nguyên văn tiếng Việt) | Enforce ở đâu |
|---|---|---|---|---|---|---|
| VAL01 | | | | | | client + server |

- Schema zod đặt tại: `lib/validations/<entity>.ts` *(chỉ import `zod`, không import `lib/db`)*
- zod v4: dùng `z.email()`, `z.uuid()`, `z.url()`
- `FormData` → dùng `z.coerce.*` cho field số/boolean
- Thứ tự validate: fail-fast hay gom hết lỗi? → `<chọn>`
- **Giá trị biên** (để test BVA): `<liệt kê, vd: 4/5/6 ký tự cho min 5>`

## 6. Hành vi & luồng xử lý — `FLW`

| Mã | Bước | Điều kiện | Kết quả | Nếu fail |
|---|---|---|---|---|
| FLW01 | | | | |

```mermaid
flowchart TD
  A[Người dùng ...] --> B{...}
```

### 6.1 Mutation *(nếu màn này có ghi dữ liệu)*
| Mã | Action | File | Thao tác DB | Idempotent | revalidate gọi hàm nào | Redirect tới |
|---|---|---|---|---|---|---|
| FLW10 | | `actions.ts` | INSERT / UPDATE / soft DELETE | | `revalidateXxx()` | |

Thứ tự bắt buộc trong action:
1. `await requireAdmin()`
2. `safeParse` (validate lại ở server)
3. thao tác DB trong `try/catch`
4. `revalidateXxx()`
5. `redirect()` — **ngoài** `try/catch`

### 6.2 Soft delete
- Xoá là `UPDATE ... SET deleted_at = now()`, **không** `DELETE`
- Slug của record đã xoá **vẫn chiếm chỗ** unique → tạo lại cùng tên ra `-2`

### 6.3 Slug *(nếu có)*
- Sinh từ field: `<field>` qua `slugify()`
- Trùng → `uniqueSlug()` thêm `-2`, `-3`…
- Đổi slug record đã tồn tại → cảnh báo UI: `Đổi slug sẽ làm hỏng link cũ đã được index`

## 7. Cache & revalidation — `CAC`

| Mã | Nội dung |
|---|---|
| CAC01 | Route này là **static** (prerender) / **dynamic** (đọc `searchParams`) — `<chọn>` |
| CAC02 | Cache tag đọc: `<CACHE_TAGS.x>` |
| CAC03 | Mutation làm mới: `revalidateXxx()` → gồm `revalidateTag(...)` + `revalidatePath(...)` |
| CAC04 | Màn/route khác bị ảnh hưởng: `<liệt kê>` |

> Đổi danh mục → phải `revalidatePath("/", "layout")` vì Header/Footer render danh mục ở **mọi** trang.

## 8. Xử lý lỗi — `ERR`

| Mã | Điều kiện | HTTP / hành vi | Message người dùng thấy (tiếng Việt) | Log |
|---|---|---|---|---|
| ERR01 | Không tìm thấy record | `notFound()` → 404 | *(trang 404 brand-styled)* | không |
| ERR02 | DB lỗi / không kết nối | giữ nguyên form + toast | | `console.error(error)` — **không log payload** |
| ERR03 | Xoá danh mục còn con | trả `ActionState.message` | `Không thể xoá danh mục đang có N bài viết` | không |
| ERR04 | Chưa đăng nhập | redirect `/admin/login?next=<path>` | | không |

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
