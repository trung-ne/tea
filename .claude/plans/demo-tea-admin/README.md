# Plan: Admin + DB + Netlify Forms + SEO cho Oolong Gia Gia

Bộ tài liệu kế hoạch cho việc chuyển site từ **site tĩnh** sang **site có DB + khu quản trị**.
Đây là source of truth: mọi lần code phải bám theo các file này, không tự ý đổi kiến trúc.

## Cách dùng bộ tài liệu này

| Khi nào | Đọc file nào |
|---|---|
| Trước khi bắt đầu bất cứ việc gì | `00-tong-quan.md` (bắt buộc) + `PROGRESS.md` để biết đang ở đâu |
| Sửa schema / thêm bảng / thêm query / giá theo size / khuyến mãi | `01-db-schema.md` |
| Di chuyển route, đụng vào `app/layout.tsx` | `02-route-group.md` |
| Đụng vào login / session / phân quyền | `03-auth.md` |
| Thêm 1 màn hình CRUD mới trong admin (kể cả sản phẩm nhiều size, khuyến mãi) | `04-admin-crud.md` |
| Thêm upload ảnh vào 1 form | `04b-upload-anh.md` |
| Sửa form khách gửi / Netlify Forms / màn hình liên hệ | `05-form-netlify.md` |
| Thêm metadata / JSON-LD / sitemap cho trang mới | `06-seo.md` |
| Chuẩn bị commit, hoặc muốn biết làm gì tiếp | `07-thu-tu-va-kiem-tra.md` + `PROGRESS.md` |
| Gặp lỗi lạ, hoặc thấy 1 hạn chế và muốn biết "đã bàn chưa" | `08-rui-ro-va-follow-up.md` |
| Chuẩn bị đưa site lên production thật (domain, Neon prod, Netlify Forms bật thật) | `09-go-live.md` |

## Thứ tự file

```
00-tong-quan.md            Context, quyết định đã chốt, phát hiện đã verify, deps & env
01-db-schema.md            Phase 1  — Drizzle schema (11 bảng, kể cả product_variants + promotions),
                            soft delete, query layer, caching
02-route-group.md          Phase 2  — tách (public)/admin, sửa 3 component blocker
03-auth.md                 Phase 3  — password, session, DAL, proxy.ts
04-admin-crud.md           Phase 4  — routes admin (6 entity CRUD), building blocks,
                            Server Action pattern, variant repeater, khuyến mãi
04b-upload-anh.md          Phase 4b — storage adapter, /api/media, ImageField
05-form-netlify.md         Phase 5  — lead schema, /api/leads, __forms.html, FranchiseForm
06-seo.md                  Phase 6  — metadata, JSON-LD, sitemap/robots, OG image, a11y
07-thu-tu-va-kiem-tra.md   Thứ tự thực thi 14 bước + toàn bộ checklist verification
08-rui-ro-va-follow-up.md  Rủi ro/gotcha + trạng thái các hạn chế + "đã cân nhắc, không làm"
09-go-live.md              Thứ tự đưa site lên production thật lần đầu — domain, Netlify Forms,
                            Search Console, verify sau go-live, rollback
PROGRESS.md                Checklist tiến độ — CẬP NHẬT sau mỗi bước hoàn thành
```

## 5 nguyên tắc không được vi phạm

Chi tiết ở `00-tong-quan.md`, nhắc lại ở đây vì đây là thứ dễ vi phạm nhất:

1. **1 ứng dụng Next.js, không tách backend riêng.** Đã cân nhắc và loại bỏ — lý do ở `08`.
2. **Không page/component nào import `lib/db` trực tiếp.** Mọi truy cập DB qua `lib/queries/*`.
3. **`requireAdmin()` là dòng đầu tiên của MỌI Server Action trong admin.** Không ngoại lệ.
4. **Mọi mutation phải gọi hàm revalidate tương ứng trong `lib/cache.ts`.** Quên = "admin sửa rồi
   mà web không đổi", bug số 1 dễ xảy ra nhất của cả dự án này.
5. **Không hard-code text thương hiệu.** Luôn từ `config/brand.ts`.

## Quan hệ với các file khác trong repo

- `CLAUDE.md` (root) — rule ngắn, luôn được load vào context. Là bản rút gọn có tính bắt buộc của
  bộ plan này. Nếu `CLAUDE.md` và plan này xung đột → **plan này đúng**, và phải sửa `CLAUDE.md`.
- `PLAN.md` (root) — plan gốc của giai đoạn làm site tĩnh (sitemap, section, animation). Vẫn còn
  giá trị cho phần UI/nội dung, nhưng mục "§8 Open decisions" về backend đã được bộ plan này chốt.
- `.claude/skills/*` — workflow thực thi cho từng loại việc, trỏ ngược về các file plan này.
- `.claude/settings.json` + `.claude/hooks/check-invariants.mjs` — PostToolUse hook **chặn tự động**
  các vi phạm quy tắc bất biến sau mỗi Write/Edit. Đây là lớp enforce duy nhất không phụ thuộc việc
  Claude có nhớ gọi skill hay không. Không lách hook — false positive thì sửa rule trong hook.
