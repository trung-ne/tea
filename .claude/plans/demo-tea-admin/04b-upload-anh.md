# 04b — Phase 4b: Upload ảnh (Netlify Blobs)

## Vấn đề

Schema có `image_url`/`cover_image_url` nhưng serverless function **không có filesystem bền** → không thể
lưu file như server truyền thống. Nếu chỉ cho admin dán URL ảnh ngoài thì thực tế dùng rất bất tiện.

Chọn **Netlify Blobs**: cùng nền tảng deploy (không thêm tài khoản, không thêm API key), có SDK Node dùng
trực tiếp trong Route Handler.

## 5 sự thật đã verify — phải thiết kế quanh chúng

| Sự thật | Nguồn | Hệ quả thiết kế |
|---|---|---|
| **Blobs KHÔNG có public URL.** "Netlify Blobs has no public URL, so serving a file to a browser always requires a function to read the entry and return it" | [Netlify KB](https://www.netlify.com/knowledge-base/netlify-blobs-vs-vercel-blob/) | Bắt buộc có route `app/api/media/[key]/route.ts` để stream ảnh ra |
| **`getStore()` gọi ở module scope sẽ throw** `MissingBlobsEnvironmentError` — env chỉ được populate *bên trong* request handler | [netlify/blobs#175](https://github.com/netlify/blobs/issues/175) | Luôn gọi `getStore()` **trong** handler, không phải top-level |
| **`next dev` thuần cũng throw** (không có `NETLIFY_BLOBS_CONTEXT`); `netlify dev` thì chạy nhưng dùng sandbox store riêng, không đọc được data production | [docs](https://docs.netlify.com/build/data-and-storage/netlify-blobs/) | **Bắt buộc có adapter filesystem cho local dev** |
| **Payload function buffered 6MB; binary base64 → hiệu dụng ~4.5MB** | [docs](https://docs.netlify.com/build/functions/configuration/) | Cap client **4MB**, không phải 5MB |
| **`getStore` là site-wide, dùng chung giữa production và deploy preview**; `getDeployStore` mới là scoped theo deploy | [docs](https://docs.netlify.com/build/data-and-storage/netlify-blobs/) | Dùng `getStore` (ảnh phải sống qua deploy), chấp nhận preview ghi vào chung |

API đã verify:
```
getStore(name, { siteID, token, consistency })
await store.set(key, value, { metadata })     // value: ArrayBuffer | Blob | string (KHÔNG nhận ReadableStream)
await store.get(key, { type })                // type: "text"(default) | "json" | "arrayBuffer" | "blob" | "stream"
await store.getWithMetadata(key, { etag, type })   // -> { data, etag, metadata } | null
await store.delete(key)
```
Giới hạn: store name ≤64 bytes, key ≤600 bytes, object ≤5GB, **metadata ≤2KB**.
Consistency mặc định là eventual (propagate ≤60s) → truyền `{ consistency: "strong" }` nếu cần
read-after-write ngay sau upload.

`next/image` với path same-origin `/api/media/...` **KHÔNG cần** `images.remotePatterns` — remotePatterns
chỉ áp dụng cho absolute remote URL (`node_modules/next/dist/docs/01-app/03-api-reference/02-components/image.md:65-71`).
Trên Netlify, `next/image` được back bởi Netlify Image CDN, path local "no configuration is required".

## Kiến trúc: interface + 2 adapter

```
lib/storage/
  index.ts        ← chọn adapter theo môi trường; export putImage / getImage / deleteImage
  types.ts        ← interface StorageAdapter (contract duy nhất mà phần còn lại của app biết)
  blobs.ts        ← adapter Netlify Blobs (production / netlify dev)
  local-fs.ts     ← adapter filesystem, ghi vào .storage/ (chỉ dev, .gitignore)
```

```ts
// lib/storage/types.ts
export type StoredImage = { key: string; url: string; contentType: string; size: number };

export type StorageAdapter = {
  put(key: string, data: ArrayBuffer, contentType: string): Promise<void>;
  get(key: string): Promise<{ data: ReadableStream | ArrayBuffer; contentType: string; etag?: string } | null>;
  delete(key: string): Promise<void>;
};
```

```ts
// lib/storage/index.ts
/**
 * Chọn adapter theo môi trường. Netlify populate NETLIFY_BLOBS_CONTEXT bên trong function;
 * next dev thuần không có -> fallback filesystem để dev không crash.
 */
function adapter(): StorageAdapter {
  const onNetlify = Boolean(process.env.NETLIFY_BLOBS_CONTEXT || process.env.NETLIFY);
  return onNetlify ? blobsAdapter() : localFsAdapter();
}

/** URL công khai của ảnh = route proxy, KHÔNG phải URL của Blobs (Blobs không có public URL). */
export function imageUrl(key: string): string {
  return `/api/media/${key}`;
}
```

**Đây là điểm mở rộng duy nhất nếu sau này đổi sang Cloudinary/UploadThing**: viết `cloudinary.ts` theo
cùng interface, sửa `adapter()`. `ImageField`, các form, các page **không phải sửa gì**.

## Key ảnh: content-hash

```ts
// vd: products/8f3a91c2e7d40b16.webp
const hash = createHash("sha256").update(buffer).digest("hex").slice(0, 16);
const key = `${folder}/${hash}.${ext}`;
```
Lợi: cùng 1 ảnh upload 2 lần → cùng key, không tốn thêm chỗ; và **cho phép cache vĩnh viễn**
(`Cache-Control: public, max-age=31536000, immutable`) vì nội dung không bao giờ đổi dưới 1 key.

## `app/api/admin/upload/route.ts`

```ts
export async function POST(request: Request) {
  await requireAdmin();                        // (1) BẮT BUỘC — đây là endpoint ghi

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return json({ message: "Thiếu file." }, 400);

  // (2) validate mime + size TRƯỚC khi đọc buffer
  if (!ALLOWED_TYPES.has(file.type)) {
    return json({ message: "Chỉ nhận ảnh JPEG, PNG hoặc WebP." }, 415);
  }
  if (file.size > MAX_UPLOAD_BYTES) {          // 4 * 1024 * 1024 — xem lý do 4MB ở trên
    return json({ message: "Ảnh tối đa 4MB. Vui lòng giảm kích thước rồi thử lại." }, 413);
  }

  const buffer = await file.arrayBuffer();
  const key = mediaKey(form.get("folder"), buffer, file.type);
  await put(key, buffer, file.type);           // getStore() được gọi BÊN TRONG adapter, trong handler này
  return json({ key, url: imageUrl(key) }, 201);
}
```

Dùng Route Handler (không phải Server Action) vì `FormData` chứa binary lớn — Route Handler xử lý
tự nhiên hơn và trả được status code HTTP đúng nghĩa (413/415).

Constant đặt ở `lib/storage/limits.ts` để client dùng chung (validate sớm phía client, tránh upload 10MB
rồi mới báo lỗi):
```ts
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
export const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
```

## `app/api/media/[key]/route.ts` — serve ảnh

```ts
export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const { key } = await params;               // catch-all: [...key] vì key có dấu "/" (products/abc.webp)
  const found = await get(key.join("/"));
  if (!found) notFound();

  return new Response(found.data, {
    headers: {
      "Content-Type": found.contentType,
      // key là content-hash -> nội dung bất biến -> cache vĩnh viễn.
      // Quan trọng: Netlify Image CDN sẽ fetch route này cho từng biến thể transform,
      // không cache dài thì mỗi lần resize là 1 function invocation nữa.
      "Cache-Control": "public, max-age=31536000, immutable",
      ...(found.etag ? { ETag: found.etag } : {}),
    },
  });
}
```
> Route phải là `app/api/media/[...key]/route.ts` (catch-all) chứ không phải `[key]`, vì key chứa `/`.

**Không** `requireAdmin()` ở route này — ảnh nội dung là public. Nhưng cũng **không** liệt kê được ảnh
(không có endpoint `list`) nên không lộ ảnh chưa dùng nếu key là hash.

## `components/admin/ImageField.tsx`

`"use client"`. Contract:
```ts
type ImageFieldProps = {
  name: string;              // tên field trong form, vd "imageUrl"
  label: string;
  folder: string;            // "products" | "news" | "stores" | "categories"
  value?: string | null;     // URL hiện tại
  onChange: (url: string | null) => void;
};
```
Hành vi:
1. Hiện preview ảnh hiện tại (dùng `next/image`) + nút "Xoá ảnh".
2. Chọn file → **validate size/mime ngay phía client** bằng constant dùng chung → nếu quá thì báo lỗi
   tiếng Việt, không gọi API.
3. Upload ngay khi chọn (không đợi submit form) → hiện spinner → nhận `{ url }` → `onChange(url)`.
   Lý do upload ngay: nếu đợi submit thì phải giữ File trong state, và lỗi upload sẽ lẫn với lỗi validate
   form khiến người dùng không biết sai ở đâu.
4. Lỗi upload → toast + giữ nguyên giá trị cũ.

Dùng chung cho `products`, `news_articles`, `stores`, `product_categories`.

## Giới hạn đã biết — ghi lại, không giải quyết ngay

- **Không tự resize / không tạo nhiều size / không CDN transform on-the-fly** như Cloudinary. Với khối
  lượng hiện tại (≤30 sản phẩm, vài chục tin/cửa hàng, 1 ảnh/entity) là đủ — `next/image` vẫn resize và
  đổi format lúc render dù ảnh gốc lấy từ Blobs.
- **Cap 4MB.** Nếu cần ảnh lớn hơn: resize phía client trước khi upload (canvas), hoặc chuyển sang
  direct-to-provider upload (bỏ qua function).
- **Deploy preview và production dùng chung store** → ảnh upload ở preview sẽ thấy ở production và ngược
  lại. Không phải bug nhưng dễ gây bối rối; nếu cần isolate thì tự namespace store name theo
  `process.env.CONTEXT`.
- **Quota free tier không verify được** — docs Netlify không công bố số GB/số operation cho Blobs.
- **`next dev` thuần dùng adapter filesystem** → ảnh upload local **không** giống ảnh trên production.
  Thư mục `.storage/` phải vào `.gitignore`.

## Checklist

- [ ] `.gitignore` thêm `.storage/`
- [ ] `getStore()` **không** xuất hiện ở module scope của bất cứ file nào
- [ ] `npm run dev` (không `netlify dev`) → upload chạy được qua adapter filesystem, **không throw**
- [ ] Upload file > 4MB (4.194.305 byte) → báo lỗi tiếng Việt phía client, không gửi request
- [ ] Upload `.svg` hoặc `.pdf` → bị chặn (415)
- [ ] `curl -X POST /api/admin/upload` khi chưa login → bị chặn
- [ ] Ảnh hiện trên trang public qua `next/image`, **không** cần thêm `images.remotePatterns`
- [ ] `curl -I /api/media/<key>` → có `Cache-Control: ...immutable` và `Content-Type` đúng
