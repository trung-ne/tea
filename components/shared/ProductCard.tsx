import Link from "next/link";
import type { Product } from "@/types/product";

/** Chưa có ảnh sản phẩm thật -> dùng hình cốc vẽ bằng CSS (xem design/00-tokens.html) làm
 * placeholder, không dùng ảnh từ site tham chiếu. Thay bằng next/image khi có ảnh thật. */
export function ProductCard({ product }: { product: Product }) {
  return (
    <Link
      href={`/san-pham/${product.slug}`}
      className="group block overflow-hidden rounded-2xl border border-brand-border shadow-sm transition-shadow hover:shadow-md"
    >
      <div className="flex h-36 items-end justify-center bg-gradient-to-b from-[#EAFBF0] to-brand-cream-dark pb-2.5">
        <MiniCup />
      </div>
      <div className="p-3.5">
        <p className="text-sm font-bold text-brand-text group-hover:text-brand-primary-dark">{product.name}</p>
        <p className="mt-1 text-[13px] font-bold text-brand-primary">{product.price.toLocaleString("vi-VN")}đ</p>
      </div>
    </Link>
  );
}

export function MiniCup({ size = 52 }: { size?: number }) {
  const height = size * 1.5;
  return (
    <div
      className="relative shadow-[0_6px_14px_rgba(0,0,0,0.12)]"
      style={{
        width: size,
        height,
        borderRadius: "16% 16% 30% 30% / 12% 12% 26% 26%",
        background: "linear-gradient(#fff 0 38%, var(--brand-primary) 38% 100%)",
      }}
    >
      <div
        className="absolute -top-1.5 left-[6%] right-[6%] rounded-full border-2 bg-white"
        style={{ height: size * 0.18, borderColor: "var(--brand-primary-dark)" }}
      />
    </div>
  );
}
