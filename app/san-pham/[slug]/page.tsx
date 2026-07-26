import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BRAND } from "@/config/brand";
import { PRODUCTS, PRODUCT_CATEGORIES, getProductBySlug, getRelatedProducts } from "@/data/products";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { ProductCard, MiniCup } from "@/components/shared/ProductCard";
import { AnimatedSection } from "@/components/shared/AnimatedSection";
import { QuoteConsultButtons } from "@/components/products/QuoteConsultButtons";

export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  return { title: product ? `${product.name} — ${BRAND.name}` : BRAND.name };
}

export default async function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) notFound();

  const category = PRODUCT_CATEGORIES.find((c) => c.slug === product.categorySlug);
  const related = getRelatedProducts(product);

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <Breadcrumb
        className="mb-6"
        items={[
          { label: "Trang chủ", href: "/" },
          { label: "Sản phẩm", href: "/san-pham" },
          { label: product.name },
        ]}
      />

      <div className="flex flex-col gap-10 md:flex-row">
        <AnimatedSection direction="left" className="flex flex-1 items-center justify-center rounded-2xl bg-gradient-to-b from-[#EAFBF0] to-brand-cream-dark py-16">
          <MiniCup size={120} />
        </AnimatedSection>
        <AnimatedSection direction="right" delay={0.15} className="flex-1">
          <p className="text-xs font-bold tracking-[0.08em] text-brand-primary-dark uppercase">{category?.name}</p>
          <h1 className="mt-2 text-3xl font-extrabold text-brand-text">{product.name}</h1>
          <p className="mt-2 text-xl font-extrabold text-brand-primary">{product.price.toLocaleString("vi-VN")}đ</p>
          <p className="mt-4 text-sm leading-relaxed text-brand-text-muted">{product.shortDescription}</p>
          <QuoteConsultButtons productName={product.name} />
          <div className="mt-7 rounded-2xl bg-brand-cream p-4.5 text-[13px] text-brand-text-muted">
            Thông tin sản phẩm: dung tích 500ml · có thể tuỳ chỉnh đường/đá · topping thêm phí.
          </div>
        </AnimatedSection>
      </div>

      {related.length > 0 ? (
        <div className="mt-14">
          <h2 className="mb-5 text-lg font-bold text-brand-text">Sản phẩm liên quan</h2>
          <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
