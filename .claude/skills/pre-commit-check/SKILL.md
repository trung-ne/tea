---
name: pre-commit-check
description: Use before reporting any coding task complete on Demo Tea, and before any commit. Runs the type/lint gates plus greps for the project's architectural invariants (no lib/db in pages, requireAdmin in every admin action, revalidate after every mutation, no any, no hardcoded brand text, no data-netlify in React forms). Triggers on "xong chưa", "kiểm tra lại", "commit", "review code", "chạy lint", or when finishing any implementation step.
---

# Kiểm tra trước khi commit — Demo Tea

Chạy **toàn bộ** phần này trước khi báo hoàn thành. Đây là cổng chất lượng, không phải tuỳ chọn.
Nếu 1 mục fail → **sửa, đừng báo xong kèm ghi chú "còn lỗi nhỏ"**.

## 1. Cổng tự động

```bash
npx tsc --noEmit
npm run lint
npm run build        # nếu đụng vào route/layout/metadata/generateStaticParams
```

Cả 3 phải xanh. `npm run build` cần `DATABASE_URL` trong `.env` (vì `generateStaticParams` query DB).

## 2. Grep các invariant kiến trúc

Chạy từng lệnh; **mọi kết quả trả về đều phải giải thích được**, nếu không thì là vi phạm.

```bash
# (1) Không page/component nào import lib/db trực tiếp — phải đi qua lib/queries/*
grep -rn "from \"@/lib/db\"" app components | grep -v "app/api/"

# (2) Mọi Server Action trong admin phải có requireAdmin()
#     -> so sánh: file nào có "use server" mà không có requireAdmin
grep -rln "\"use server\"" app/admin lib/actions
grep -rln "requireAdmin" app/admin lib/actions

# (3) Mọi action mutation phải gọi revalidate*
grep -rn "db.insert\|db.update\|db.delete" app/admin lib/actions
grep -rn "revalidate" app/admin lib/actions

# (4) Không any / không as any
grep -rn ": any\|as any\|<any>" app components lib types

# (5) Không hard-code text thương hiệu ngoài config/brand.ts
grep -rn "Demo Tea" app components lib data | grep -v "config/brand.ts"

# (6) React form KHÔNG được có data-netlify (adapter Netlify fail build)
grep -rn "data-netlify\|netlify-honeypot" app components

# (7) getStore() không được ở module scope (MissingBlobsEnvironmentError)
grep -rn "getStore(" lib app

# (8) Không middleware.ts (Next 16 dùng proxy.ts)
ls middleware.ts 2>/dev/null && echo "VI PHẠM: phải là proxy.ts"

# (9) Không console.log sót lại
grep -rn "console.log" app components lib

# (10) zod v4: không dùng dạng deprecated
grep -rn "z.string().email()\|z.string().uuid()" app components lib
```

### Cách đọc kết quả

| Grep | Kết quả hợp lệ duy nhất |
|---|---|
| (1) `lib/db` | Chỉ `lib/queries/*`, `lib/auth/*`, `scripts/*`, và Route Handler trong `app/api/` |
| (2) `requireAdmin` | **Mọi** file có `"use server"` trong `app/admin` phải nằm trong danh sách có `requireAdmin` |
| (3) `revalidate` | Mọi file có `db.insert/update/delete` phải có lời gọi `revalidate*()` |
| (4) `any` | Rỗng. Không ngoại lệ |
| (5) "Demo Tea" | Chỉ `config/brand.ts`. (Chuỗi trong `.claude/plans/` và `PLAN.md` không tính) |
| (6) `data-netlify` | Chỉ `public/__forms.html` (không nằm trong `app`/`components` nên grep phải rỗng) |
| (7) `getStore(` | Phải nằm **bên trong** function body, không ở top-level module |
| (8) `middleware.ts` | Không tồn tại |
| (9) `console.log` | Rỗng. `console.error`/`console.warn` có chủ đích thì được, nhưng **không được log payload** |
| (10) zod cũ | Rỗng — dùng `z.email()`, `z.uuid()` |

## 3. Rà tay theo loại thay đổi

### Nếu đụng DB / query
- [ ] Query public filter **cả** `published = true` **và** `notDeleted(...)`
- [ ] List query **JOIN sẵn** tên quan hệ (không N+1 — mỗi query Neon HTTP là 1 round-trip)
- [ ] Hàm cached không nhận cả object entity làm argument (`unstable_cache` key theo argument serialize)
- [ ] Migration đã `db:generate` + đọc SQL + commit file trong `drizzle/`
- [ ] **Test thật**: sửa 1 record trong `/admin` → reload trang public → thấy đổi

### Nếu đụng Server Action
- [ ] `requireAdmin()` là dòng đầu
- [ ] `safeParse` ở server (không tin client)
- [ ] `redirect()`/`notFound()` **ngoài** `try/catch`
- [ ] `revalidate*()` được gọi trước redirect
- [ ] `console.error(error)` — không kèm payload

### Nếu đụng component
- [ ] Server component là mặc định; `"use client"` chỉ khi cần state/interactivity
- [ ] Component cần data + interactivity → **tách 2 file** (`X.tsx` server + `XClient.tsx` client),
      không biến cả cây thành client
- [ ] **Không** gọi query ở module scope của file `"use client"`
- [ ] Tái dùng component có sẵn trong `components/shared/` và `components/admin/` thay vì viết mới
- [ ] Thiếu component UI → `npx shadcn add`, không tự viết
- [ ] Animation dùng hằng số từ `lib/animations.ts`, không `transition={{ duration: 0.4 }}` rời rạc
- [ ] Màu dùng class `brand-*`, không hex trong JSX (ngoại lệ duy nhất: `opengraph-image.tsx`, phải có comment)

### Nếu thêm trang public
- [ ] Có `buildMetadata` (title + **description**)
- [ ] Đã thêm vào `app/sitemap.ts`
- [ ] Đúng 1 `<h1>`; `SectionHeader` → `<h2>`; card → `<h3>`
- [ ] Có breadcrumb (`PageHero` hoặc `Breadcrumb`)
- [ ] Test breakpoint mobile

### Nếu đụng form khách
- [ ] Xem checklist trong skill `lead-form` (5 chỗ phải sửa khi thêm field)

## 4. Clean code — rà nhanh

- [ ] Không code chết, không import không dùng, không biến không dùng
- [ ] Không copy-paste khối > 10 dòng (tách helper/component dùng chung)
- [ ] Tên biến/hàm nói đúng việc nó làm; không viết tắt tối nghĩa
- [ ] Comment giải thích **vì sao**, không phải **làm gì** (code đã nói làm gì)
- [ ] Mật độ comment khớp với code xung quanh — không đột nhiên comment từng dòng
- [ ] Mọi text hiển thị cho người dùng là **tiếng Việt** (kể cả message lỗi)
- [ ] Không `TODO`/`FIXME` mới mà không nói cho người dùng biết

## 5. Bám plan + Detail Design

- [ ] Thay đổi này **khớp** với `.claude/plans/demo-tea-admin/`?
- [ ] Nếu **lệch khỏi plan** → phải **sửa file plan tương ứng** trong cùng commit, và nói rõ cho người
      dùng biết đã lệch chỗ nào, vì sao. Đừng để plan và code nói 2 chuyện khác nhau.
- [ ] Nếu định thêm dependency mới ngoài danh sách trong `00-tong-quan.md` → **hỏi trước**
- [ ] Nếu đã dùng skill `code-from-dd` trước khi code (bắt buộc cho hạng mục có DD) → đối chiếu lại
      từng mã mục (`UI`/`VAL`/`FLW`/`ERR`/`SEC`/`DB`/`CAC`/`SEO`) trong **cả bộ FE+API+BE** với code vừa
      viết. Lệch mục nào → sửa code cho khớp, hoặc sửa DD (bump version) nếu DD sai/lỗi thời — **không
      được** để code và DD nói khác nhau
  - **Không có DD** mà lẽ ra phải có (màn hình mới/API mới/đổi schema/đổi luồng/đổi phân quyền) →
    dừng lại, viết bộ DD bằng skill `detail-design` trước khi báo hoàn thành
- [ ] Nếu đã có test case ở `test-case/` cho hạng mục này → chạy lại, cập nhật ma trận truy vết
- [ ] `PROGRESS.md` đã tick những gì vừa xong
- [ ] Nếu phát hiện hạn chế/gotcha mới → thêm vào `08-rui-ro-va-follow-up.md`

## 6. Báo cáo trung thực

- Nếu test fail → **nói rõ kèm output**, không im lặng
- Nếu bỏ qua 1 phần scope → **nói rõ bỏ phần nào, vì sao**
- Nếu chỉ chạy được `tsc` mà không chạy được `build` (vd thiếu `DATABASE_URL`) → **nói rõ**, đừng
  ngầm coi như đã verify
- Xong và đã verify thì nói thẳng, không rào trước đón sau
