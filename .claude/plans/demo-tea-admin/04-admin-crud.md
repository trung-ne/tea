# 04 — Phase 4: Admin UI + CRUD

## Routes (slug tiếng Việt, đồng bộ với site public)

| Route | Nội dung |
|---|---|
| `/admin/login` | public (ngoài `(protected)`) |
| `/admin` | dashboard: đếm từng entity, 5 submission mới nhất, badge số `new` |
| `/admin/tin-tuc` · `/moi` · `/[id]` | tin tức |
| `/admin/danh-muc-tin-tuc` | danh mục tin tức (list + create/edit inline + đổi thứ tự) |
| `/admin/san-pham` · `/moi` · `/[id]` | sản phẩm (+ filter theo danh mục & published) |
| `/admin/danh-muc-san-pham` | danh mục sản phẩm |
| `/admin/cua-hang` · `/moi` · `/[id]` | cửa hàng |
| **`/admin/khuyen-mai` · `/moi` · `/[id]`** | **khuyến mãi** (entity thứ 6, có CRUD) |
| `/admin/hoi-dap` · `/moi` · `/[id]` | FAQ |
| `/admin/danh-muc-hoi-dap` | danh mục FAQ |
| `/admin/lien-he` | danh sách yêu cầu liên hệ (filter `status` + `form_type`) |
| `/admin/lien-he/[id]` | chi tiết: full payload + đổi status + ghi `admin_note` |
| `/admin/tai-khoan` | đổi mật khẩu |

`params` ở mọi route `[id]` là **Promise**:
```ts
const { id } = await params;
const numericId = Number(id);
if (!Number.isInteger(numericId) || numericId <= 0) notFound();
```

## shadcn cần thêm

```bash
npx shadcn@latest add form table sonner alert-dialog dropdown-menu checkbox switch popover command skeleton
```
| Component | Dùng cho |
|---|---|
| `form` | bắt buộc theo CLAUDE.md (`FormField`/`FormMessage` wiring) |
| `table` | `DataTable` |
| `sonner` | toast — `<Toaster />` đặt trong `(protected)/layout.tsx` |
| `alert-dialog` | `DeleteConfirm` |
| `dropdown-menu` | menu action từng dòng |
| `checkbox` / `switch` | `published`, `featured`, `show_on_franchise` |
| `popover` + `command` | `ProvinceCombobox`, category picker |
| `skeleton` | loading state |

Đã có sẵn, tái dùng: `button`, `input`, `label`, `textarea`, `select`, `badge`, `card`, `separator`,
`dialog`, `sheet` (mobile admin nav), `tabs`, `accordion` (dùng cho `/hoi-dap`).

**Cố ý KHÔNG thêm `@tanstack/react-table`**: 6–30 dòng mỗi entity → table server-render + filter qua
`searchParams` đơn giản hơn, không cần client JS, không thêm dependency.

## Building blocks — viết 1 lần trong `components/admin/`

| File | Contract |
|---|---|
| `AdminShell.tsx` | sidebar + topbar (tên admin, nút logout) + `{children}`; mobile dùng `Sheet` |
| `AdminSidebar.tsx` | mảng nav; `"use client"` để `usePathname()` highlight route đang mở |
| `DataTable.tsx` | server component generic: `{ rows: T[]; columns: { key; header; className?; cell: (row: T) => ReactNode }[]; empty: string }` |
| `RowActions.tsx` | `DropdownMenu`: link "Sửa" + `DeleteConfirm` |
| `DeleteConfirm.tsx` | `"use client"`, `AlertDialog`, nhận Server Action đã bind + label entity; `useTransition` cho pending; toast success/error |
| `StatusBadge.tsx` | `published` → "Đã xuất bản"/"Bản nháp"; submission `status` → `new`="Mới"(default) / `contacted`="Đã liên hệ"(secondary) / `done`="Hoàn tất"(outline) |
| `FormShell.tsx` | `<Form>` + card + footer sticky với `SubmitButton` + link "Huỷ" |
| `TextField` `TextareaField` `NumberField` `SelectField` `SwitchField` | wrapper mỏng trên `FormField` — để 7 form entity không lặp 8 dòng mỗi input |
| `SlugField.tsx` | `"use client"`; watch field title/name → auto-fill `slug` bằng `slugify()`, **dừng khi user tự sửa slug** (set `dirty` ref); hiện preview URL công khai; **cảnh báo khi đổi slug của row đã tồn tại** ("Đổi slug sẽ làm hỏng link cũ đã được index") |
| `ProvinceCombobox.tsx` | `"use client"`, `Popover`+`Command`, `options: string[]`, cho phép nhập giá trị mới |
| `SubmitButton.tsx` | `"use client"`, `useFormStatus()`/`isPending` → disabled + `Loader2` spinner |
| `ImageField.tsx` | xem `04b-upload-anh.md` |
| **`VariantRepeater.tsx`** | `"use client"` — bảng động cho `product_variants`: mỗi dòng có `sizeLabel` (Input, để trống = không có size) + `price` (NumberField) + nút xoá; nút "Thêm mức giá". Dùng RHF `useFieldArray`. Ràng buộc: **≥1 dòng**, `sizeLabel` không trùng, `price ≥ 0`. Preset nhanh: nút "L + XL" tạo sẵn 2 dòng |
| **`DateRangeField.tsx`** | `"use client"` — cặp `startsAt`/`endsAt` cho khuyến mãi; validate `endsAt >= startsAt`; để trống = không giới hạn thời gian |

## Slug

```ts
// lib/slugify.ts
export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")  // bỏ dấu tổ hợp (kể cả horn U+031B)
    .replace(/đ/g, "d").replace(/Đ/g, "D")   // đ/Đ KHÔNG phân rã bằng NFD -> phải replace tay
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100)
    .replace(/-+$/g, "");
}
```

`lib/db/slug.ts` — `uniqueSlug()` thử `base`, `base-2`, `base-3`… tới `-50`.
**Bắt buộc dùng ở cả create VÀ edit** (edit thì loại trừ id hiện tại). Lý do: bỏ dấu tiếng Việt làm
"Trà đào" và "Tra dao", hay "Trà sữa nướng" và "Trà sữa Nướng", **collapse về cùng 1 slug** → đâm vào
unique constraint với 1 lỗi Postgres thô. Cũng phải guard slug rỗng (title chỉ có emoji/dấu câu) →
fallback `bai-viet-${Date.now()}`.

Nhắc lại từ `01`: slug của row đã soft-delete **vẫn chiếm chỗ** → tạo lại cùng tên sẽ ra `-2`.

## Mutations: Server Actions (không phải Route Handler)

Lý do: `redirect()` + `revalidateTag()` chạy in-process; có sẵn CSRF Origin/Host check; không phải tự
viết tầng URL/HTTP cho 7 entity × 3 operation. Route Handler chỉ dành cho đúng 3 việc:
`/api/leads`, `/api/admin/upload`, `/api/media/[key]`.

**Zod schema ở `lib/validations/*.ts`** — 1 file/entity, **chỉ import `zod`, không bao giờ import
`lib/db`** (để client component import được). Dùng `z.coerce.*` vì server parse từ `FormData` (toàn string).

```ts
// lib/actions/types.ts
export type ActionState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};
export const IDLE: ActionState = { ok: false };
```

## Pattern chuẩn — copy nguyên xi cho mọi action

```ts
// app/admin/(protected)/tin-tuc/actions.ts
"use server";

export async function createNewsAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();                       // (1) LUÔN là dòng đầu tiên. Không ngoại lệ.

  const parsed = newsFormSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      ok: false,
      message: "Vui lòng kiểm tra lại các trường được đánh dấu.",
      fieldErrors: parsed.error.flatten().fieldErrors,   // (2) validate LẠI ở server, không tin client
    };
  }
  const v = parsed.data;

  let created: { slug: string };
  try {
    const slug = await uniqueNewsSlug(v.slug?.trim() || slugify(v.title));
    const [row] = await db.insert(newsArticles).values({ ...v, slug }).returning({ slug: newsArticles.slug });
    created = row;
  } catch (error) {
    console.error("[createNewsAction]", error);   // (3) log error, KHÔNG log payload (có thể chứa PII)
    return { ok: false, message: "Không lưu được bài viết. Vui lòng thử lại." };
  }

  revalidateNews();                            // (4) BẮT BUỘC — quên là bug số 1 của dự án này
  redirect(`/admin/tin-tuc?created=${created.slug}`);   // (5) NGOÀI try/catch — redirect hoạt động bằng throw
}
```

### 5 quy tắc bất biến của mọi Server Action

1. **`requireAdmin()` là dòng đầu tiên.** Layout không phải ranh giới bảo mật.
2. **Validate lại bằng zod ở server.** Client validation chỉ là UX.
3. **`console.error` chỉ log error object, không log payload** — `contact_submissions` và form khách chứa
   PII (tên/điện thoại/email).
4. **Gọi hàm `revalidate*()` tương ứng trong `lib/cache.ts`** trước khi redirect.
5. **`redirect()` / `notFound()` phải ở NGOÀI `try/catch`** — chúng báo hiệu bằng cách throw, đặt trong
   `try` sẽ bị `catch` nuốt và trả về lỗi giả trong khi thực ra đã lưu thành công.

## Client form

```tsx
"use client";
const form = useForm<NewsFormValues>({ resolver: zodResolver(newsFormSchema), defaultValues: {...} });
const [pending, startTransition] = useTransition();

const onSubmit = form.handleSubmit((values) => {
  const fd = new FormData();
  Object.entries(values).forEach(([k, v]) => fd.set(k, String(v ?? "")));
  startTransition(async () => {
    const res = await action({ ok: false }, fd);   // chỉ resolve khi THẤT BẠI (thành công thì đã redirect)
    if (res.fieldErrors) {
      for (const [field, msgs] of Object.entries(res.fieldErrors)) {
        if (msgs?.[0]) form.setError(field as keyof NewsFormValues, { message: msgs[0] });
      }
    }
    if (res.message) toast.error(res.message);
  });
});
```

Toast **thành công** không đặt được ở đây (action đã redirect) → list page đọc `searchParams.created` rồi
1 client component nhỏ `useEffect` → `toast.success`.

## Xoá = soft delete

```ts
await db.update(newsArticles).set({ deletedAt: new Date() }).where(eq(newsArticles.id, id));
```
Bind per-row: `deleteNewsAction.bind(null, row.id)` truyền vào `DeleteConfirm`.

**Xoá category** (không soft delete) → FK `restrict` sẽ chặn. Xử lý:
1. Pre-check bằng query `count` để có message đẹp: `"Không thể xoá danh mục đang có 8 bài viết."`
2. **Vẫn giữ `catch`** làm backstop cho race condition.
3. **Không** đổi sang `cascade` — 1 click sai sẽ xoá 8 sản phẩm.

## Hiệu năng admin

Admin list page **không cache** (phải thấy dữ liệu mới nhất) và mỗi query Neon HTTP = **1 round-trip**.
→ **Luôn JOIN trong list query**, không bao giờ N+1 (list 30 sản phẩm rồi lookup category từng dòng =
31 round-trip).

## Sản phẩm + variants — màn phức tạp nhất, làm riêng

Form sản phẩm là màn duy nhất có **quan hệ 1-n phải lưu cùng lúc** (product + n variant).

**Lưu variant: xoá hết rồi insert lại**, không diff từng dòng:
```ts
// trong updateProductAction, sau khi update product
await db.delete(productVariants).where(eq(productVariants.productId, id));
await db.insert(productVariants).values(v.variants.map((x, i) => ({
  productId: id, sizeLabel: x.sizeLabel ?? "", price: x.price, sortOrder: i,
})));
```
Lý do: variant không có ID nghiệp vụ, không được tham chiếu từ đâu, và ≤10 dòng → diff phức tạp hơn mà
không lợi ích gì. ⚠️ Driver Neon HTTP **không có transaction** → dùng `db.batch([del, ins])` để 2 câu
lệnh đi cùng 1 request, tránh trạng thái "đã xoá variant cũ mà chưa kịp insert mới".

**Zod schema có mảng lồng**:
```ts
const variantSchema = z.object({
  sizeLabel: z.string().trim().max(20).default(""),
  price: z.coerce.number().int().min(0).max(100_000_000),
});
export const productFormSchema = z.object({
  /* … */
  variants: z.array(variantSchema)
    .min(1, "Cần ít nhất 1 mức giá")
    .max(10, "Tối đa 10 mức giá")
    .refine((arr) => new Set(arr.map((x) => x.sizeLabel)).size === arr.length, {
      message: "Size bị trùng", path: ["variants"],
    }),
});
```
⚠️ **Mảng lồng không đi qua `Object.fromEntries(formData)` được.** Form sản phẩm phải submit
`variants` dạng JSON string trong 1 field ẩn, rồi server `JSON.parse` trước khi `safeParse` — hoặc
dùng `formData.getAll()` với tên field kiểu `variants[0].price`. **Chọn cách JSON string**: đơn giản,
ít chỗ sai, và `VariantRepeater` vốn giữ state dạng array rồi.

## Khuyến mãi — lưu ý riêng

- `revalidatePromotions()` phải làm mới **cả trang chủ, /khuyen-mai, và 3 route sản phẩm** (badge hiện
  trên card + detail). Đây là hàm revalidate lan rộng nhất — xem `01-db-schema.md`.
- Điều kiện "đang chạy" phụ thuộc `CURRENT_DATE` → khuyến mãi **tự hết hạn** mà không ai bấm gì. Nghĩa là
  cache có thể hiển thị khuyến mãi hết hạn tối đa 1 giờ (`revalidate: 3600`). Chấp nhận; nếu cần chính
  xác hơn thì hạ `revalidate` cho riêng query promotions.
- List admin nên hiện cột trạng thái tính toán: `Đang chạy` / `Chưa bắt đầu` / `Đã kết thúc` / `Bản nháp`
  — không chỉ hiện `published`.

## Thứ tự làm — 1 entity / 1 commit, dễ → khó

1. news categories → 2. product categories → 3. faq categories → 4. faqs → 5. stores →
6. **khuyến mãi** → 7. products (**+ variants, phức tạp nhất**) → 8. news

Sau **mỗi** entity: mở trang public tương ứng, sửa 1 record trong admin, reload trang public → phải thấy
đổi. Đây là test `revalidateTag` + `revalidatePath`, và là bug dễ xảy ra nhất.

## Checklist cho mỗi màn CRUD mới

- [ ] `lib/validations/<entity>.ts` — schema dùng chung client/server, `z.coerce.*` cho field số/boolean
- [ ] `lib/queries/admin/<entity>.ts` — list (JOIN sẵn) + getById, không cache, filter `notDeleted`
- [ ] `actions.ts` — create/update/delete, đủ 5 quy tắc bất biến ở trên
- [ ] List page — `DataTable` + filter qua `searchParams` + `RowActions` + empty state tiếng Việt
- [ ] Form component — RHF + zodResolver + `SlugField` (nếu có slug) + `ImageField` (nếu có ảnh)
- [ ] Hàm `revalidate*()` tương ứng đã tồn tại trong `lib/cache.ts` và được gọi
- [ ] Test: tạo → sửa → soft delete → kiểm trang public đã cập nhật ở cả 3 bước
- [ ] `npx tsc --noEmit` và `npm run lint` xanh
