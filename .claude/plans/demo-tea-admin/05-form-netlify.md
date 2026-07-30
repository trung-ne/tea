# 05 — Phase 5: Form khách + Netlify Forms + màn hình liên hệ

## Luồng: DB-first, Netlify best-effort

```
[Form trong browser]
  1) POST /api/leads (JSON)
       └─ SERVER: zod → honeypot → time-trap → rate limit → INSERT contact_submissions
                  → trả { id }
       └─ thất bại: trả lỗi → hiện error state, KHÔNG hiện success
  2) nếu NEXT_PUBLIC_NETLIFY_FORMS_ENABLED === "true":
       POST /__forms.html  (urlencoded, fire-and-forget, .catch(noop))
       └─ Netlify Forms submission list + email notification
  3) onSubmitted() → panel thành công (giữ đúng UX hiện tại)
```

### Vì sao thứ tự này

| Phương án | Lý do loại |
|---|---|
| Server POST sang Netlify từ Route Handler | Chưa có doc nào xác nhận Netlify nhận POST không đến từ browser; và request sẽ mang IP/User-Agent của function → **Akismet rất dễ đánh spam**, mọi lead âm thầm vào mục Spam |
| Browser POST Netlify, Server Action ghi DB song song | 2 entry point độc lập; Netlify thành công mà DB fail → lead chỉ tồn tại trong UI Netlify |
| `Promise.allSettled` song song | Nhanh hơn chút nhưng không hiện được error state đúng (cái nào fail?) và có thể gửi email cho lead không có trong DB |

Bảng failure mode:

| Sự cố | Hành vi |
|---|---|
| DB down | `/api/leads` trả 500 → hiện error, user retry được. **Không** gọi Netlify (tránh email cho lead không tồn tại). Trade-off: lead mất nếu DB down — chấp nhận vì DB là source of truth đã tuyên bố |
| Netlify Forms down / chưa detect / 404 | Lead **đã** trong DB; `.catch()` chỉ `console.warn`. Chỉ mất email thông báo. **Đây là asymmetry quan trọng và là lý do DB đi trước** |
| Local dev | `NEXT_PUBLIC_NETLIFY_FORMS_ENABLED` không set → bước 2 skip hoàn toàn, không có 404 rác trong console |
| Double submit | `isSubmitting` disable nút (đã có trong 4 form) + `submissionId` (`crypto.randomUUID()`, ổn định theo lần mount) là cột `unique` → retry trả về id của row cũ thay vì insert thêm |
| Bot | honeypot `bot-field` + time-trap (<3s) + rate limit ≤5 lead/IP/10 phút, cả 3 check ở server |

## `public/__forms.html`

**4 form riêng**, không phải 1 form gộp. Lý do: Netlify UI tách danh sách submission theo form, cấu hình
email riêng cho từng form (**franchise → inbox nhượng quyền**, 3 form còn lại → inbox marketing), Akismet
có baseline riêng, và không phải chịu union-of-all-fields với 60% cột trống. Chi phí chỉ là 4 block HTML chết.

```html
<!doctype html>
<!--
  Netlify Forms detection stub. KHÔNG phải trang cho người dùng.
  Netlify parse HTML tĩnh lúc deploy; page Next App Router không bao giờ được ghi ra HTML tĩnh,
  nên định nghĩa form + field phải nằm ở đây.  Docs: https://opennext.js.org/netlify/forms
  QUY TẮC:
    - TUYỆT ĐỐI không thêm data-netlify / netlify vào <form> trong React — adapter Netlify sẽ FAIL BUILD.
    - Netlify chỉ nhận field name có mặt ở đây. Thêm field mới trong React BẮT BUỘC phải thêm ở đây
      và redeploy, nếu không giá trị bị bỏ âm thầm.
    - Client POST urlencoded tới /__forms.html (xem lib/leads/submit.ts).
-->
<html lang="vi">
  <head>
    <meta charset="utf-8" />
    <title>forms</title>
    <meta name="robots" content="noindex, nofollow" />
  </head>
  <body>
    <form name="contact" data-netlify="true" netlify-honeypot="bot-field" hidden>
      <input type="hidden" name="form-name" value="contact" />
      <input name="bot-field" /><input name="name" /><input name="phone" /><input name="email" />
      <input name="address" /><input name="note" />
      <input name="source_page" /><input name="submission_id" />
    </form>

    <form name="quote" data-netlify="true" netlify-honeypot="bot-field" hidden>
      <input type="hidden" name="form-name" value="quote" />
      <input name="bot-field" /><input name="product_name" /><input name="name" />
      <input name="phone" /><input name="email" />
      <input name="source_page" /><input name="submission_id" />
    </form>

    <form name="consultation" data-netlify="true" netlify-honeypot="bot-field" hidden>
      <input type="hidden" name="form-name" value="consultation" />
      <input name="bot-field" /><input name="name" /><input name="phone" />
      <input name="source_page" /><input name="submission_id" />
    </form>

    <form name="franchise" data-netlify="true" netlify-honeypot="bot-field" hidden>
      <input type="hidden" name="form-name" value="franchise" />
      <input name="bot-field" /><input name="name" /><input name="phone" /><input name="email" />
      <input name="province" /><input name="model" /><input name="budget" /><input name="area" />
      <input name="note" />
      <input name="source_page" /><input name="submission_id" />
    </form>
  </body>
</html>
```

Field name phía Netlify là **snake_case**; camelCase chỉ tồn tại trong TS. `source_page` lấy từ
`window.location.pathname` — cho sales biết lead đến từ `/san-pham/tra-sua-nuong` hay từ CTA header.

## `lib/validations/lead.ts` — dùng chung client ⇄ server

```ts
export const LEAD_KINDS = ["contact", "quote", "consultation", "franchise"] as const;
export type LeadKind = (typeof LEAD_KINDS)[number];

/** Field mọi form đều mang — chống spam + attribution. Không hiện cho user. */
const meta = z.object({
  botField: z.literal("").optional(),          // honeypot: có nội dung => bot
  renderedAt: z.number().int().nonnegative(),  // Date.now() lúc mount
  sourcePage: z.string().max(300).optional(),
  submissionId: z.uuid(),
});

export const contactLeadSchema      = z.object({ kind: z.literal("contact"), ... }).merge(meta);
export const quoteLeadSchema        = z.object({ kind: z.literal("quote"), ... }).merge(meta);
export const consultationLeadSchema = z.object({ kind: z.literal("consultation"), ... }).merge(meta);
export const franchiseLeadSchema    = z.object({ kind: z.literal("franchise"), ... }).merge(meta);

export const leadSchema = z.discriminatedUnion("kind", [
  contactLeadSchema, quoteLeadSchema, consultationLeadSchema, franchiseLeadSchema,
]);
```

Field dùng chung: `name` (min 2), `phone` (min 9, max 20, regex `/^[0-9+()\s.-]+$/`), `optionalEmail`
(`z.union([z.literal(""), z.email()])`).

**Chuyển 3 schema đang nằm rải trong `ContactForm.tsx`/`QuoteForm.tsx`/`ConsultationForm.tsx` vào file
này.** Form RHF dùng branch schema đã `.omit()` phần meta → `FormValues` sạch, không lẫn plumbing, nhưng
server vẫn validate full union.

> zod v4: dùng `z.email()`, `z.uuid()` — **không** `z.string().email()` (dạng deprecated đang có trong code).

## `FranchiseForm` — form riêng, có trường định tính

`/nhuong-quyen` hiện dùng chung `ContactForm`. Tách riêng vì franchise là conversion giá trị cao nhất của
site và **cả trang `/nhuong-quyen` là pitch cho 2 mô hình cụ thể** — biết khách quan tâm mô hình nào, ở
tỉnh nào, ngân sách bao nhiêu biến 1 raw lead thành qualified lead.

`components/shared/contact-modals/FranchiseForm.tsx`, props `{ onSubmitted }` giống 3 form kia (để
`ContactModals` sau này mở được như dialog thứ 4):

| Field | Kiểu |
|---|---|
| `name`, `phone` | required |
| `email` | optional |
| `province` | **`Input` free text**, không phải Select — cố ý: `getProvinces()` hiện chỉ trả tỉnh **đã có cửa hàng**, đúng ngược với nhu cầu franchise (muốn cả tỉnh chưa có); và VN đang sáp nhập tỉnh nên list cứng sẽ lỗi thời |
| `model` | `Select` từ `FRANCHISE_MODELS` (đã có trong `data/franchise.ts`) |
| `budget` | `Select` từ `FRANCHISE_BUDGET_BANDS` — **thêm mới** vào `data/franchise.ts`: `"Dưới 300 triệu" \| "300 - 500 triệu" \| "500 - 800 triệu" \| "Trên 800 triệu"` |
| `area` | `Input`, diện tích mặt bằng (m²) |
| `note` | `Textarea` optional |

`components/franchise/FranchiseRegisterForm.tsx` chỉ đổi `<ContactForm>` → `<FranchiseForm>`.

## Files

| File | Nội dung |
|---|---|
| `lib/leads/netlify-fields.ts` | `toNetlifyPayload(lead)` — map lead sang đúng field name snake_case của `__forms.html` |
| `lib/leads/submit.ts` | `"use client"`, `submitLead(lead)` — luồng 3 bước ở trên. **Netlify POST phải ở đây (browser), không ở server** |
| `hooks/useLeadSubmit.ts` | `submissionId` + `renderedAt` ổn định theo lần mount (`useRef`), state `error`, `honeypotProps` để 4 form register `bot-field` giống nhau |
| `app/api/leads/route.ts` | xem dưới |

```ts
// app/api/leads/route.ts — thứ tự check bắt buộc
const parsed = leadSchema.safeParse(await request.json());
if (!parsed.success) return json({ message: "Dữ liệu không hợp lệ." }, 400);
const lead = parsed.data;

// 1. Honeypot: DROP ÂM THẦM, trả 200 — không cho bot biết nó bị phát hiện
if (lead.botField) return json({ id: "ignored" }, 200);

// 2. Time-trap: người thật cần >3s ngay cả với form 2 field
if (Date.now() - lead.renderedAt < 3_000) return json({ message: "Vui lòng thử lại sau vài giây." }, 429);

// 3. Rate limit theo IP. x-nf-client-connection-ip là header IP thật của Netlify
const ip = request.headers.get("x-nf-client-connection-ip")
        ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
if (await countRecentLeadsByIp(ip, 10 * 60_000) >= 5) {
  return json({ message: "Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau." }, 429);
}

// 4. Insert idempotent theo submission_id
const { id } = await insertLead({ ...lead, ip, userAgent: request.headers.get("user-agent") });
return json({ id }, 201);
```

`insertLead` phải là `ON CONFLICT (submission_id) DO UPDATE SET updated_at = now() RETURNING id`.

## Refactor 4 form — giữ nguyên API

Public API của cả 4 component **không đổi** → `ContactModals.tsx`, `ContactPageForm.tsx` không cần sửa.
Chỉ thay `console.log` bằng `useLeadSubmit` + thêm 1 dòng lỗi `role="alert"`:

```tsx
const { submit, error, honeypotProps } = useLeadSubmit<FormValues>("contact");
...
<form onSubmit={handleSubmit(async (v) => { if (await submit(v)) onSubmitted(); })} noValidate>
  <input type="text" {...honeypotProps} />
  {/* …field hiện tại, không đổi… */}
  {error ? <p role="alert" className="text-xs text-destructive">{error}</p> : null}
  <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Đang gửi…" : "Gửi liên hệ"}</Button>
</form>
```

**Sửa luôn bug đang có**: `QuoteForm.tsx` truyền `values:` cho `useForm` (escape hatch controlled-values)
thay vì `defaultValues:` → form bị reset về `defaultProductName` mỗi lần parent re-render.

## `/admin/lien-he`

- List: filter theo `status` và `form_type` qua `searchParams`; cột `netlify_synced` để biết lead nào
  chưa đẩy được sang Netlify.
- Detail: full payload + `Select` đổi status (`new`/`contacted`/`done`) + `Textarea` ghi `admin_note`.
- **Không** soft delete bảng này (xem `01`). **Không** log payload ra console (PII).
- Dashboard `/admin` hiện badge số lead `status = "new"`.

## `netlify.toml`

Về mặt kỹ thuật là tuỳ chọn (Netlify auto-detect Next 16, tự cài/cập nhật adapter OpenNext), nhưng cần
để set env theo context:

```toml
[build.environment]
  NODE_VERSION = "22"
  NEXT_PUBLIC_NETLIFY_FORMS_ENABLED = "true"

[context.production.environment]
  SEO_INDEXABLE = "true"
[context.deploy-preview.environment]
  SEO_INDEXABLE = "false"
[context.branch-deploy.environment]
  SEO_INDEXABLE = "false"
```

**Không** thêm `[[plugins]] package = "@netlify/plugin-nextjs"` — Netlify docs nói pinning "not
recommended", adapter tự cài và tự cập nhật.

## Người dùng phải tự bấm trong Netlify dashboard (không làm được bằng code)

1. **Forms → Enable form detection**, sau đó **deploy lại**. Netlify chỉ ghi nhận form ở deploy *sau khi*
   bật detection — bật rồi mà không deploy lại thì không có form nào xuất hiện.
2. Xác nhận 4 form hiện ra: `contact`, `quote`, `consultation`, `franchise`.
3. **Site configuration → Notifications → Form submission notifications → Add notification → Email**,
   làm **từng form một**, chọn "Verified submissions only". Đây chính là email thông báo —
   **không thêm Resend/nodemailer vào code.** Franchise → inbox nhượng quyền; 3 form kia → marketing.
4. (Tuỳ chọn) Outgoing webhook trên form `franchise` nếu muốn đẩy Slack/CRM sau.

Cần biết:
- **Quota free 100 submission/tháng.** Vượt thì Netlify ngừng nhận; DB vẫn ghi bình thường, chỉ mất email.
- **reCAPTCHA KHÔNG dùng được** với pattern `__forms.html`: widget được inject vào file tĩnh mà file đó
  `hidden` và không bao giờ render cho người dùng → không có gì để giải, không có `g-recaptcha-response`
  để gửi. Không tìm thấy doc nào cho thấy reCAPTCHA chạy với pattern này. → Chỉ dựa vào honeypot +
  Akismet (Netlify tự chạy, spam vào list riêng) + 3 check server-side ở trên.
- Limit: 8MB/request, 30s timeout.

## Checklist

- [ ] Grep toàn repo: **không** `<form>` React nào có `data-netlify` hoặc `netlify-honeypot`
- [ ] Dev: submit → có row trong `contact_submissions`, `netlify_synced=false`, **không** có 404
      `/__forms.html` trong console
- [ ] Submit lại cùng 1 form (không reload) → **không** tạo row thứ 2
- [ ] Điền honeypot bằng devtools → trả 200 nhưng **không** có row
- [ ] Submit trong <3s → 429
- [ ] Submit 6 lần trong 10 phút → lần 6 bị 429
- [ ] Tắt DB (đổi `DATABASE_URL` sai) → form hiện error state, **không** hiện panel thành công
- [ ] Sau deploy: 4 form hiện trong Netlify UI, submit thật → thấy trong list + nhận được email
