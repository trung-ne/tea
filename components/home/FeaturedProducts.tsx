import Link from "next/link";
import { getFeaturedProducts } from "@/data/products";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { ProductCard } from "@/components/shared/ProductCard";
import { StaggerContainer } from "@/components/shared/StaggerContainer";
import { StaggerItem } from "@/components/shared/StaggerItem";

export function FeaturedProducts() {
  const products = getFeaturedProducts();

  return (
    <section className="mx-auto max-w-7xl px-6 py-16">
      <SectionHeader
        eyebrow="Menu"
        title="Sản phẩm nổi bật"
        description="Những thức uống được yêu thích nhất."
      />
      <StaggerContainer className="grid grid-cols-2 gap-5 md:grid-cols-4">
        {products.map((product) => (
          <StaggerItem key={product.slug}>
            <ProductCard product={product} />
          </StaggerItem>
        ))}
      </StaggerContainer>
      <div className="mt-7 text-center">
        <Link
          href="/san-pham"
          className="inline-block rounded-full border-2 border-brand-primary px-6 py-2.5 text-sm font-bold text-brand-primary"
        >
          Xem toàn bộ menu
        </Link>
      </div>
    </section>
  );
}
