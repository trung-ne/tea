import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/config/brand";
import { NEWS_CATEGORIES, getNewsByCategory } from "@/data/news";
import { PageHero } from "@/components/shared/PageHero";
import { NewsCard } from "@/components/shared/NewsCard";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: `Tin tức — ${BRAND.name}`,
};

export default async function NewsPage({
  searchParams,
}: {
  searchParams: Promise<{ "danh-muc"?: string }>;
}) {
  const { "danh-muc": categorySlug } = await searchParams;
  const articles = getNewsByCategory(categorySlug);

  return (
    <>
      <PageHero
        eyebrow="Blog"
        title="Tin tức"
        breadcrumb={[{ label: "Trang chủ", href: "/" }, { label: "Tin tức" }]}
      />
      <div className="mx-auto max-w-7xl px-6 py-10">
        <div className="mb-7 flex flex-wrap gap-2.5">
          <Link
            href="/tin-tuc"
            className={cn(
              "rounded-full border px-4.5 py-2.5 text-[13px] font-semibold",
              !categorySlug
                ? "border-brand-primary bg-brand-primary text-white"
                : "border-brand-border text-brand-text-muted hover:border-brand-primary hover:text-brand-primary",
            )}
          >
            Tất cả
          </Link>
          {NEWS_CATEGORIES.map((cat) => (
            <Link
              key={cat.slug}
              href={`/tin-tuc?danh-muc=${cat.slug}`}
              className={cn(
                "rounded-full border px-4.5 py-2.5 text-[13px] font-semibold",
                categorySlug === cat.slug
                  ? "border-brand-primary bg-brand-primary text-white"
                  : "border-brand-border text-brand-text-muted hover:border-brand-primary hover:text-brand-primary",
              )}
            >
              {cat.name}
            </Link>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-5 md:grid-cols-3">
          {articles.map((article) => (
            <NewsCard key={article.slug} article={article} />
          ))}
        </div>
      </div>
    </>
  );
}
