# DD-BE-002 — Khuyến mãi (Backend / Data access)

| | |
|---|---|
| **Mã DD** | DD-BE-002 |
| **Loại** | Tầng truy cập dữ liệu cho tính năng khuyến mãi |
| **Version / Ngày** | 1.0 · 2026-08-01 |
| **Truy vết** | `DD-DATA-001-schema-tong-the.md` mục 2.2/2.4 |
| **Trạng thái** | Draft |

## Liên kết bộ 3
| Tầng | File |
|---|---|
| FE | `doc/DD-ADM-002-FE-quan-ly-khuyen-mai.md` |
| API | `doc/DD-API-002-khuyen-mai-actions.md` |
| **BE (file này)** | Query/mutation/cache |

## 0. Open Question — Không có

## 1. Phạm vi

**Mục tiêu**: Toàn bộ hàm `lib/queries/promotions.ts` + logic tính "đang chạy"/"đã hết hạn", cache tag,
và hàm `revalidatePromotions()` — hàm revalidate lan rộng nhất dự án.

## 2. Bảng liên quan

| Bảng | Vai trò | DD định nghĩa |
|---|---|---|
| `promotions` | Entity chính | `DD-DATA-001` mục 2.2 |

## 3. Query đọc — `DB`

| Mã | Hàm | Public/Admin | Điều kiện | Cache tag | revalidate |
|---|---|---|---|---|---|
| DB01 | `getActivePromotions()` | Public | `active` (xem điều kiện dưới) | `promotions` | 3600 |
| DB02 | `getHomePromotions()` | Public | `active` + `show_on_home` | `promotions` | 3600 |
| DB03 | `getProductBadgePromotions()` | Public | `active` + `show_on_products` | `promotions` | 3600 |
| DB04 | `getPromotionBySlug(slug)` | Public | `active` + `eq(slug)` | `promotions` | 3600 |
| DB05 | `getAllPromotionSlugs()` | Public | `active` — dùng cho `generateStaticParams` + `app/sitemap.ts` | `promotions` | 3600 |
| DB-admin | `listPromotionsAdmin()` | Admin | `deleted_at IS NULL` (không filter `published`/ngày — admin thấy hết để tính cột trạng thái) | — (không cache) | — |

### Điều kiện `active` — dùng chung, viết 1 chỗ

```ts
// lib/queries/promotions.ts
const active = and(
  eq(promotions.published, true),
  isNull(promotions.deletedAt),
  or(isNull(promotions.startsAt), lte(promotions.startsAt, sql`CURRENT_DATE`)),
  or(isNull(promotions.endsAt), gte(promotions.endsAt, sql`CURRENT_DATE`)),
);
```

⚠️ **Phụ thuộc `CURRENT_DATE` + cache `revalidate: 3600`** → khuyến mãi hết hạn có thể còn hiện tối đa
1 giờ trước khi cache tự làm mới (rủi ro #28, chấp nhận — xem `08-rui-ro-va-follow-up.md`).

### Bảng quyết định trạng thái (dùng cho `listPromotionsAdmin()` tính cột UI03)

| `published` | `startsAt` | `endsAt` | Trạng thái tính toán |
|---|---|---|---|
| false | — | — | `Bản nháp` |
| true | NULL hoặc ≤hôm nay | NULL hoặc ≥hôm nay | `Đang chạy` |
| true | > hôm nay | — | `Chưa bắt đầu` |
| true | — | < hôm nay | `Đã kết thúc` |

## 4. Mutation — `DB`

| Mã | Action gọi | Thao tác | Idempotent | Transaction |
|---|---|---|---|---|
| DB10 | `createPromotionAction` | `INSERT promotions` | Không | 1 câu lệnh |
| DB11 | `updatePromotionAction` | `UPDATE promotions` | Có | 1 câu lệnh |
| DB12 | `deletePromotionAction` | `UPDATE promotions SET deleted_at = now()` (soft delete) | Có | 1 câu lệnh |

Không cần `db.batch()` — mỗi mutation chỉ 1 câu lệnh SQL, khác với sản phẩm (`DD-BE-001`).

### Slug
`uniqueSlug()` dùng chung (giống `DD-BE-001`), sinh từ `title`.

## 5. Cache & revalidation — `CAC`

```ts
// lib/cache.ts
/**
 * Khuyến mãi hiện ở NHIỀU nơi: strip trang chủ, badge trên card + detail sản phẩm,
 * và trang /khuyen-mai. Sửa 1 khuyến mãi phải làm mới hết — KHÔNG được chỉ revalidate /khuyen-mai.
 */
export function revalidatePromotions() {
  revalidateTag(CACHE_TAGS.promotions);
  revalidatePath("/");
  revalidatePath("/khuyen-mai");
  revalidatePath("/khuyen-mai/[slug]", "page");
  revalidatePath("/san-pham");
  revalidatePath("/san-pham/[slug]", "page");
  revalidatePath("/san-pham/danh-muc/[slug]", "page");
}
```

| Mã | Nội dung |
|---|---|
| CAC01 | Hàm trên — **6 `revalidatePath` + 1 `revalidateTag`**, thiếu bất kỳ dòng nào → 1 trong 3 nơi hiển thị (trang chủ / `/khuyen-mai` / badge sản phẩm) không cập nhật |
| CAC02 | Tag: `CACHE_TAGS.promotions` |
| CAC03 | Route bị ảnh hưởng: `/`, `/khuyen-mai`, `/khuyen-mai/[slug]`, `/san-pham`, `/san-pham/[slug]`, `/san-pham/danh-muc/[slug]` |

## 6. JSON-LD builder (thuộc BE vì là logic build dữ liệu, FE chỉ render `<script>`)

```ts
// lib/seo/schema.ts
export function promotionOfferSchema(p: Promotion): Offer {
  return {
    "@type": "Offer",
    name: p.title,
    description: p.description ?? undefined,
    ...(p.startsAt ? { validFrom: p.startsAt } : {}),
    ...(p.endsAt ? { validThrough: p.endsAt } : {}),
    seller: { "@id": ORG_ID },
  };
}
```
`/khuyen-mai` bọc toàn bộ trong `ItemList`. **Không** dùng `FAQPage`/`SpecialAnnouncement`.

## 7. Hiệu năng

| Tiêu chí | Giá trị |
|---|---|
| Index dùng | `promotions_active_idx (published, starts_at, ends_at)`, `promotions_placement_idx (show_on_home, show_on_products, sort_order)` |
| Round-trip / lần gọi | 1 mỗi hàm |

## 8. Rủi ro đã biết liên quan

| # | Rủi ro | Xử lý |
|---|---|---|
| 28 | `CURRENT_DATE` + cache trễ tối đa 1h | Chấp nhận |
| 29 | `revalidatePromotions()` dễ thiếu path khi copy-paste sang entity khác | Comment rõ trong code, test case kiểm đủ 3 nơi |

## 9. Verify

- [ ] `npx tsc --noEmit` xanh
- [ ] Insert 1 khuyến mãi `endsAt` = hôm qua → `getActivePromotions()` không trả về
- [ ] Sửa `showOnHome` true→false → trang chủ mất khuyến mãi ngay sau `revalidatePromotions()`
- [ ] `listPromotionsAdmin()` hiện đúng cột trạng thái theo bảng quyết định ở mục 3
