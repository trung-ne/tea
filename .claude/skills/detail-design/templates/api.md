# DD-API-<NNN> — <Tên endpoint / action>

| | |
|---|---|
| **Mã DD** | DD-API-<NNN> |
| **Loại** | Route Handler (`app/api/.../route.ts`) / Server Action (`"use server"`) |
| **Đường dẫn / tên hàm** | `POST /api/...` hoặc `createXxxAction` |
| **Version / Ngày** | 1.0 · YYYY-MM-DD |
| **Truy vết** | Plan: `<file>.md` mục `<X>` |
| **Trạng thái** | Draft / Reviewed / Approved |

## Liên kết bộ 3 *(bắt buộc nếu API này phục vụ 1 màn hình cụ thể)*
| Tầng | File |
|---|---|
| FE | `doc/DD-<VÙNG>-<NNN>-FE-<ten>.md` — hiển thị lỗi/loading, sự kiện người dùng |
| **API (file này)** | Request/response contract, validate, luồng xử lý, bảo mật |
| BE | `doc/DD-BE-<NNN>-<ten>.md` — chi tiết SQL/Drizzle, cache tag, ràng buộc dữ liệu |

## 0. Open Question
| # | Câu hỏi | Người chốt | Ảnh hưởng |
|---|---|---|---|

## 1. Mục tiêu & phạm vi

**Mục tiêu**:

**Vì sao là Route Handler chứ không Server Action** *(hoặc ngược lại)*:
> Mặc định của dự án là **Server Action** cho mọi CRUD admin. Route Handler chỉ dùng cho đúng 3 việc:
> `/api/leads` (cần browser gọi rồi tự POST tiếp sang Netlify), `/api/admin/upload` (binary FormData),
> `/api/media/[...key]` (stream ảnh). Nếu DD này là Route Handler thứ 4 → **phải giải thích**.

**NGOÀI phạm vi**:

## 2. Hợp đồng interface

### 2.1 Request
| | |
|---|---|
| Method | |
| Content-Type | `application/json` / `multipart/form-data` / `application/x-www-form-urlencoded` |
| Auth | `requireAdmin()` / công khai / cookie session |

**Body / FormData**
| Field | Kiểu | Bắt buộc | Giới hạn | Ghi chú |
|---|---|---|---|---|
| | | | | |

**Headers đọc tới**
| Header | Dùng làm gì | Fallback |
|---|---|---|
| `x-nf-client-connection-ip` | IP thật (Netlify) | `x-forwarded-for` → `"unknown"` |

### 2.2 Response
| HTTP | Khi nào | Body | Message người dùng thấy |
|---|---|---|---|
| 200 | | | |
| 201 | | `{ id: ... }` | |
| 400 | Validate fail | `{ message }` | `Dữ liệu không hợp lệ.` |
| 401/403 | Chưa/không đủ quyền | | |
| 413 | Payload quá lớn | `{ message }` | `Ảnh tối đa 4MB...` |
| 415 | Sai định dạng | `{ message }` | |
| 429 | Rate limit / time-trap | `{ message }` | `Bạn đã gửi quá nhiều yêu cầu...` |
| 500 | Lỗi hệ thống | `{ message }` | `Không thể lưu thông tin. Vui lòng thử lại.` |

*(Server Action thì thay bảng này bằng `ActionState`: `{ ok, message?, fieldErrors? }` + hành vi
`redirect()`.)*

## 3. Validate — `VAL`

| Mã | Field | Rule | Message | Ghi chú |
|---|---|---|---|---|
| VAL01 | | | | |

- Schema: `lib/validations/<x>.ts` — **dùng chung client/server**, chỉ import `zod`
- Server **luôn** validate lại (quy tắc #5) — kể cả khi client đã validate
- **Giá trị biên để test BVA**: `<liệt kê>`

## 4. Luồng xử lý — `FLW`

Thứ tự các bước là **một phần của spec**, không phải chi tiết implement.

| Mã | Bước | Nếu fail thì |
|---|---|---|
| FLW01 | `await requireAdmin()` *(nếu là endpoint ghi của admin)* | |
| FLW02 | Parse + `safeParse` | trả 400 |
| FLW03 | | |
| FLW0n | | |

```mermaid
sequenceDiagram
  participant C as Client
  participant S as Server (Netlify Function)
  participant DB as Neon Postgres
  C->>S: ...
  S->>DB: ...
  DB-->>S: ...
  S-->>C: ...
```

### 4.1 Tính chất giao dịch
| Câu hỏi | Trả lời |
|---|---|
| Có nhiều thao tác ghi không? | |
| Cần atomic? | Driver Neon HTTP **không có `transaction()`** → dùng `db.batch()` nếu cần |
| **Idempotent** theo key nào? | vd `submission_id` unique → `ON CONFLICT DO UPDATE ... RETURNING id` |
| Retry an toàn? | |

### 4.2 Thứ tự bắt buộc *(nếu có)*
> Ví dụ `/api/leads`: **ghi DB trước**, POST Netlify sau và từ **browser** — đảo thứ tự sẽ gửi email
> cho lead không tồn tại trong DB; POST từ server sẽ bị Akismet đánh spam.

## 5. Truy cập DB — tham chiếu, không lặp lại

> Chi tiết SQL/Drizizzle, JOIN, index, số round-trip, cache tag và toàn bộ `revalidatePath` liệt kê ở
> **`DD-BE-<NNN>`**. Mục này chỉ ghi **API gọi hàm BE nào**, không mô tả lại logic bên trong.

| Mã | Action/route gọi | Hàm BE tương ứng | File |
|---|---|---|---|
| | `createXxxAction` | `insertXxx()` / `db.batch([...])` | xem `DD-BE-<NNN>-DB1x` |

## 6. Cache & revalidation — tham chiếu

| Mã | Nội dung |
|---|---|
| CAC01 | Endpoint này có làm dữ liệu public cũ đi? Có / Không |
| CAC02 | Gọi `revalidateXxx()` — **định nghĩa đầy đủ ở `DD-BE-<NNN>-CAC*`**, ở đây chỉ nêu tên hàm |

## 7. Bảo mật — `SEC`

| Mã | Nội dung | Cách xử lý |
|---|---|---|
| SEC01 | Xác thực | `requireAdmin()` là **dòng đầu tiên** *(layout không phải ranh giới bảo mật — action bị POST trực tiếp bằng curl được)* |
| SEC02 | CSRF | Server Action: Next check Origin/Host + `serverActions.allowedOrigins`. Route Handler: `<cách xử lý>` |
| SEC03 | Rate limit | `<ngưỡng cụ thể + cửa sổ thời gian>` |
| SEC04 | Chống bot | honeypot `bot-field` (drop **âm thầm**, trả 200) + time-trap `< 3000ms` → 429 |
| SEC05 | PII | Field nào là PII; **không log payload**; chỉ `console.error(error)` |
| SEC06 | Rò rỉ thông tin | Message lỗi **chung chung** — không tiết lộ email/record có tồn tại hay không |
| SEC07 | Open redirect | `safeNext()` chỉ cho path bắt đầu `/admin`, chặn `//evil.com` |

## 8. Xử lý lỗi — `ERR`

| Mã | Điều kiện | Response | Log level | Có gọi Netlify/bên thứ 3 nữa không |
|---|---|---|---|---|
| ERR01 | | | `console.error(error)` | |

**Nguyên tắc**: lỗi của dịch vụ phụ (Netlify Forms, upload) **không được** làm fail thao tác chính nếu
dữ liệu đã vào DB — chỉ log + đánh cờ (vd `netlify_synced = false`).

## 9. Phi chức năng — `NFR`

| Mã | Tiêu chí | Ngưỡng |
|---|---|---|
| NFR01 | Thời gian phản hồi p95 | |
| NFR02 | Giới hạn payload | Netlify function buffered **6MB**, binary base64 → hiệu dụng **~4.5MB** |
| NFR03 | Timeout | Netlify sync function 60s (không cấu hình được) |
| NFR04 | CPU nặng | vd bcrypt cost 11 ≈ 150ms — **không** gọi trong loop |

## 10. Test hook / cách verify bằng lệnh

Ghi sẵn lệnh để test case dùng lại:
```bash
# thành công
curl -i -X POST http://localhost:3000/api/... -H "Content-Type: application/json" -d '{...}'
# chưa đăng nhập -> phải bị chặn
curl -i -X POST http://localhost:3000/api/admin/...
```

## 11. Rủi ro đã biết liên quan
| # | Rủi ro (từ `08-rui-ro-va-follow-up.md`) | Xử lý |
|---|---|---|
