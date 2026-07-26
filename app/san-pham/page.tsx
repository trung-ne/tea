import type { Metadata } from "next";
import { BRAND } from "@/config/brand";
import { PageHero } from "@/components/shared/PageHero";
import { ProductsListing } from "@/components/products/ProductsListing";

export const metadata: Metadata = {
  title: `Sản phẩm — ${BRAND.name}`,
};

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { page } = await searchParams;

  return (
    <>
      <PageHero
        eyebrow="Menu"
        title="Sản phẩm"
        breadcrumb={[{ label: "Trang chủ", href: "/" }, { label: "Sản phẩm" }]}
      />
      <div className="mx-auto max-w-7xl px-6 py-10">
        <ProductsListing activeCategorySlug="san-pham-noi-bat" page={Number(page) || 1} />
      </div>
    </>
  );
}
