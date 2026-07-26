import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BRAND } from "@/config/brand";
import { PRODUCT_CATEGORIES } from "@/data/products";
import { PageHero } from "@/components/shared/PageHero";
import { ProductsListing } from "@/components/products/ProductsListing";

export function generateStaticParams() {
  return PRODUCT_CATEGORIES.filter((c) => c.slug !== "san-pham-noi-bat").map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = PRODUCT_CATEGORIES.find((c) => c.slug === slug);
  return { title: `${category?.name ?? "Sản phẩm"} — ${BRAND.name}` };
}

export default async function ProductCategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { slug } = await params;
  const { page } = await searchParams;
  const category = PRODUCT_CATEGORIES.find((c) => c.slug === slug);
  if (!category) notFound();

  return (
    <>
      <PageHero
        eyebrow="Menu"
        title={category.name}
        breadcrumb={[{ label: "Trang chủ", href: "/" }, { label: "Sản phẩm", href: "/san-pham" }, { label: category.name }]}
      />
      <div className="mx-auto max-w-7xl px-6 py-10">
        <ProductsListing activeCategorySlug={slug} page={Number(page) || 1} />
      </div>
    </>
  );
}
