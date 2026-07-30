---
name: lead-form
description: Use when touching any customer-facing form on Demo Tea (contact, quote, consultation, franchise), the lead submission pipeline, Netlify Forms integration, or the admin submissions screen. Triggers on "form liên hệ", "form báo giá", "form tư vấn", "đăng ký nhượng quyền", "netlify form", "lead", "thêm field vào form", "email thông báo", or any edit to components/shared/contact-modals/*, public/__forms.html, app/api/leads/, lib/leads/, lib/validations/lead.ts.
---

# Form khách & Netlify Forms — Demo Tea

Đọc `.claude/plans/demo-tea-admin/05-form-netlify.md` trước khi bắt đầu.

## Luồng — đừng thay đổi thứ tự

```
Form (browser)
  1) POST /api/leads (JSON)  → zod → honeypot → time-trap → rate limit → INSERT DB → { id }
  2) nếu bật env: POST /__forms.html (urlencoded, fire-and-forget) → Netlify → email
  3) onSubmitted() → panel thành công
```

**DB đi trước vì nó là source of truth.** Netlify chết → lead vẫn còn, chỉ mất email. Nếu đảo thứ tự
thì có thể gửi email cho lead không tồn tại trong DB.

**Netlify POST bắt buộc từ browser, không từ server.** POST từ Netlify Function sẽ mang IP/User-Agent
của function → Akismet rất dễ đánh spam, mọi lead âm thầm vào mục Spam. Không có doc nào xác nhận
server-side POST được chấp nhận.

## ⚠️ Thêm 1 field mới vào form — 5 chỗ phải sửa

Bỏ sót bất kỳ chỗ nào → **field bị mất âm thầm, không có lỗi nào báo**.

1. `public/__forms.html` — thêm `<input name="ten_field_snake_case" />` vào form tương ứng.
   **Netlify chỉ nhận field name đã khai ở đây lúc deploy.** Thêm ở React mà quên đây → giá trị bị bỏ.
2. `lib/validations/lead.ts` — thêm vào branch schema tương ứng.
3. `lib/leads/netlify-fields.ts` — map camelCase (TS) → snake_case (Netlify).
4. Component form — thêm input + `register`.
5. `lib/db/schema.ts` (`contact_submissions`) + migration nếu cần lưu vào DB.
6. `/admin/lien-he/[id]` — hiện field mới ở màn chi tiết.

Sau đó: **phải deploy lại** để Netlify detect field mới.

## Cấm tuyệt đối

- ❌ **Không thêm `data-netlify` / `netlify-honeypot` vào `<form>` React** → adapter Netlify **fail
  build**. Attribute đó chỉ tồn tại trong `public/__forms.html`.
- ❌ Không set `NETLIFY_NEXT_VERIFY_FORMS=false` để lách lỗi build — sửa nguyên nhân.
- ❌ Không thêm Resend / nodemailer / SendGrid. Email thông báo do **Netlify Forms** gửi, cấu hình
  trong dashboard (Site configuration → Notifications), không phải trong code.
- ❌ Không thêm reCAPTCHA — **không dùng được** với pattern `__forms.html` (widget inject vào file
  hidden, không ai giải được, không có `g-recaptcha-response` để gửi).
- ❌ **Không log payload form** ra console — chứa PII (tên, điện thoại, email, địa chỉ).
- ❌ Không bỏ qua bất kỳ check nào trong `/api/leads` (honeypot / time-trap / rate limit).

## Thêm 1 loại form mới (loại thứ 5)

1. Thêm vào `LEAD_KINDS` trong `lib/validations/lead.ts` + branch schema mới + thêm vào
   `discriminatedUnion`.
2. Thêm `<form name="ten-moi">` vào `public/__forms.html`.
3. Thêm case vào `toNetlifyPayload()`.
4. Thêm value vào enum `submissionFormEnum` trong schema DB + migration.
5. Component form mới trong `components/shared/contact-modals/`, props **`{ onSubmitted: () => void }`**
   (giống 4 form hiện có) để `ContactModals` mở được như dialog.
6. Dùng `useLeadSubmit<FormValues>("ten-moi")` — **không tự viết lại logic submit**.
7. Cấu hình email notification cho form mới trong Netlify dashboard.

## Sửa form có sẵn

- Giữ **nguyên public API** (`{ onSubmitted }`, `{ defaultProductName?, onSubmitted }`) để
  `ContactModals.tsx` / `ContactPageForm.tsx` / `FranchiseRegisterForm.tsx` không phải sửa.
- Schema nằm ở `lib/validations/lead.ts`, **không** khai zod trong component.
- Form RHF dùng branch schema đã `.omit({ kind, botField, renderedAt, sourcePage, submissionId })` —
  `useLeadSubmit` tự gắn lại phần meta.
- Luôn có `<input type="text" {...honeypotProps} />` và dòng lỗi `role="alert"`.
- `useForm({ defaultValues })` — **không** `useForm({ values })` (values là escape hatch
  controlled-values, làm form reset mỗi lần parent re-render; đây là bug đã có trong `QuoteForm`).

## Test bắt buộc

- [ ] Submit ở dev → có row trong `contact_submissions`, `netlify_synced=false`, **không** 404
      `/__forms.html` trong console
- [ ] Submit lại (không reload) → **không** tạo row thứ 2 (idempotency theo `submission_id`)
- [ ] Điền honeypot bằng devtools → trả 200 nhưng **không** có row
- [ ] Submit trong <3s → 429
- [ ] Submit 6 lần / 10 phút → lần 6 bị 429
- [ ] `DATABASE_URL` sai → hiện error state, **không** hiện panel thành công
- [ ] Grep: không `<form>` React nào có `data-netlify`
- [ ] Sau deploy: form hiện trong Netlify UI + submit thật nhận được email

## Cần biết

- Quota free Netlify Forms: **100 submission/tháng**. Vượt thì Netlify ngừng nhận; DB vẫn ghi, chỉ mất
  email. Đây là lý do DB là source of truth chứ không phải Netlify.
- Form detection phải **bật trong UI Netlify rồi deploy lại** — bật mà không deploy lại thì không form
  nào xuất hiện.
- `contact_submissions` **không** soft delete (lead là dữ liệu gốc; xoá thật khi khách yêu cầu).
