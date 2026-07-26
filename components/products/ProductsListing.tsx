import Link from "next/link";
import { PRODUCT_CATEGORIES, getProductsByCategory } from "@/data/products";
import { ProductCard } from "@/components/shared/ProductCard";
import { Pagination } from "@/components/shared/Pagination";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 8;

export function ProductsListing({ activeCategorySlug, page }: { activeCategorySlug: string; page: number }) {
  const allProducts = getProductsByCategory(activeCategorySlug);
  const totalPages = Math.max(1, Math.ceil(allProducts.length / PAGE_SIZE));
  const currentPage = Math.min(Math.max(page, 1), totalPages);
  const products = allProducts.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const baseHref = activeCategorySlug === "san-pham-noi-bat" ? "/san-pham" : `/san-pham/danh-muc/${activeCategorySlug}`;

  return (
    <div>
      <div className="mb-7 flex flex-wrap gap-2.5">
        {PRODUCT_CATEGORIES.map((cat) => {
          const href = cat.slug === "san-pham-noi-bat" ? "/san-pham" : `/san-pham/danh-muc/${cat.slug}`;
          const active = cat.slug === activeCategorySlug;
          return (
            <Link
              key={cat.slug}
              href={href}
              className={cn(
                "rounded-full border px-4.5 py-2.5 text-[13px] font-semibold",
                active
                  ? "border-brand-primary bg-brand-primary text-white"
                  : "border-brand-border text-brand-text-muted hover:border-brand-primary hover:text-brand-primary",
              )}
            >
              {cat.name}
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
        {products.map((product) => (
          <ProductCard key={product.slug} product={product} />
        ))}
      </div>

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        hrefFor={(p) => `${baseHref}${p > 1 ? `?page=${p}` : ""}`}
      />
    </div>
  );
}
