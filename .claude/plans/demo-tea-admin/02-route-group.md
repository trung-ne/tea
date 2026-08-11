# 02 — Phase 2: Tách route group (bước rủi ro cao nhất)

> **Làm thành 1 commit riêng, không trộn với thay đổi logic nào.** Đây là bước duy nhất mà sai sót gây
> 404 trên trang đang chạy.

## Vấn đề

`app/layout.tsx` hiện bọc **mọi thứ**:
```
SmoothScrollProvider → ContactModalsProvider → Header + <main>{children}</main> + Footer
                                              + FloatingContactButtons + ContactModals
```
Nếu tạo `app/admin/layout.tsx` thì nó **nest bên trong** layout đó → admin sẽ thừa hưởng:
- Lenis smooth-scroll (đánh nhau với sidebar sticky)
- Header marketing + Footer marketing
- Nút Zalo/hotline nổi góc màn hình

Phương án render có điều kiện bằng `usePathname()` **bị loại**: nó buộc root layout thành client
component, và root layout vốn không nhận được pathname ở phía server.

## Giải pháp: route group

```
app/
  layout.tsx                       ← RÚT GỌN: chỉ <html>/<body>, fonts, globals.css, metadata gốc
  favicon.ico  globals.css           (giữ nguyên vị trí)
  (public)/
    layout.tsx                     ← MỚI: toàn bộ chrome marketing (chuyển từ layout gốc xuống)
    page.tsx                       ← git mv từ app/page.tsx
    ve-chung-toi/page.tsx          ← git mv
    san-pham/page.tsx              ← git mv
    san-pham/[slug]/page.tsx       ← git mv
    san-pham/danh-muc/[slug]/page.tsx  ← git mv
    tin-tuc/page.tsx               ← git mv
    tin-tuc/[slug]/page.tsx        ← git mv
    he-thong-cua-hang/page.tsx     ← git mv
    nhuong-quyen/page.tsx          ← git mv
    lien-he/page.tsx               ← git mv
    hoi-dap/page.tsx               ← MỚI (Phase 5/6, chưa tạo ở bước này)
    khuyen-mai/page.tsx            ← MỚI (Phase 4/6)
    khuyen-mai/[slug]/page.tsx     ← MỚI
  admin/
    login/page.tsx                 ← bare, không sidebar, KHÔNG requireAdmin
    login/LoginForm.tsx
    login/actions.ts
    (protected)/
      layout.tsx                   ← requireAdmin() + AdminShell + <Toaster /> + metadata noindex
      page.tsx                     ← dashboard
      ...                          ← các màn CRUD
```

**Route group (dấu ngoặc) không xuất hiện trong URL** → cả 10 URL public giữ nguyên, không cần redirect.

## Vì sao `(protected)` là group lồng, không phải `app/admin/layout.tsx`

Để `/admin/login` render **không** sidebar và **không** gọi `requireAdmin()` (nếu không thì login page
cũng bị redirect về chính nó → vòng lặp), trong khi mọi route `/admin/*` khác được bảo vệ bởi 1 layout duy
nhất.

⚠️ **Layout không phải ranh giới bảo mật** — nó không đảm bảo chạy lại ở mọi lần client-side navigate
trong cùng group. Vì vậy `requireAdmin()` **cũng** phải nằm ở đầu mọi Server Action. Xem `03-auth.md`.

## `app/layout.tsx` sau khi rút gọn

Giữ: `<html lang="vi">`, `<body>`, 2 font Geist (`--font-sans`, `--font-geist-mono`), import
`globals.css`, `export const metadata` (sẽ mở rộng ở Phase 6), `export const viewport`.
Bỏ (chuyển xuống `(public)/layout.tsx`): mọi provider và mọi component chrome.

Admin thừa hưởng `metadata` gốc là chấp nhận được — mỗi trang/layout admin tự set
`robots: { index: false, follow: false }` để đè lại.

## 3 component blocker phải sửa cùng bước này

Sửa ở bước này nhưng **vẫn để chúng đọc `data/*.ts`** — build xanh, UI không đổi 1 pixel. Việc đổi nguồn
sang `lib/queries/*` là bước 7 riêng.

### `components/layout/Header.tsx` — tách server/client
Hiện là `"use client"` (cần `useState` cho mobile Sheet) nhưng import `PRODUCT_CATEGORIES` và
`NEWS_CATEGORIES`. Client component không `await` query được.

- **Mới `components/layout/HeaderClient.tsx`** — `"use client"`, nhận props
  `{ productCategories: ProductCategory[]; newsCategories: NewsCategory[] }`, chứa toàn bộ markup
  tương tác hiện tại.
- **`Header.tsx`** thành **async server component** mỏng: await 2 query rồi render `<HeaderClient …/>`.
- `Header` chỉ được dùng từ layout → chỗ gọi không phải sửa gì.

Sửa luôn 2 vấn đề đang có trong file này (chi tiết ở `06-seo.md`):
- Desktop nav **lặp lại 5 link dạng JSX literal** trong khi `NAV_LINKS` chỉ dùng cho mobile Sheet →
  thêm 1 route phải sửa 2 chỗ. Dùng chung `NAV_LINKS` cho cả hai.
- Trigger dropdown là `<span className="cursor-default">` trong `.group` chỉ mở bằng `group-hover` →
  keyboard không tới được. Đổi thành `<button aria-expanded aria-controls>` + `group-focus-within:`.

### `components/home/ScrollShowcase.tsx` — blocker cứng
```
"use client";
const products = getFeaturedProducts();   // ← dòng ~11, MODULE SCOPE trong client component
```
Sửa: `export function ScrollShowcase({ products }: { products: Product[] })`, xoá const module scope,
truyền từ `app/(public)/page.tsx`: `<ScrollShowcase products={featured} />`.

**Không sửa trước bước 7 thì build fail với lỗi "cannot import server-only module into a client
component" trỏ vào `lib/db`** — không trỏ vào nguyên nhân thật, mất thời gian debug.

### `components/shared/NewsCard.tsx`
Hiện tự resolve tên danh mục từ `NEWS_CATEGORIES`. Đổi prop type thành `article: NewsListItem` (có sẵn
`categoryName` do query layer JOIN) và render `article.categoryName`.

## Ảnh hưởng streaming cần biết

Sau khi đổi nguồn (bước 7), `app/(public)/layout.tsx` sẽ `await` 2 query DB trước khi phát ra byte đầu
tiên. Cả 2 đều `unstable_cache` với `revalidate: 3600` nên trạng thái bình thường là đọc cache.
**Đừng thêm query chưa cache vào layout, và đừng `await` DAL auth ở đó.**

## Checklist khi làm bước này

- [ ] `git mv` từng page, **không copy-paste** (giữ history)
- [ ] Không còn file page nào sót lại trực tiếp trong `app/` (sót → lỗi duplicate route lúc build, dễ
      thấy; **để sai độ sâu thư mục → 404 âm thầm, khó thấy**)
- [ ] `npm run build` xanh
- [ ] Click thủ công **cả 10 URL**: `/`, `/ve-chung-toi`, `/san-pham`, 1 product detail,
      1 category, `/tin-tuc`, 1 news detail, `/he-thong-cua-hang`, `/nhuong-quyen`, `/lien-he`
- [ ] Kiểm mobile Sheet nav vẫn mở được, dropdown Sản phẩm/Tin tức vẫn ra
- [ ] Kiểm smooth scroll (Lenis) + animation GSAP `ScrollShowcase` vẫn chạy
- [ ] Commit riêng với message rõ: `refactor: tách route group (public) tách biệt chrome marketing`
