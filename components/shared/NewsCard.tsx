import Link from "next/link";
import type { NewsArticle } from "@/types/news";
import { NEWS_CATEGORIES } from "@/data/news";

export function NewsCard({ article }: { article: NewsArticle }) {
  const category = NEWS_CATEGORIES.find((c) => c.slug === article.categorySlug);
  const date = new Date(article.publishedAt).toLocaleDateString("vi-VN");

  return (
    <Link
      href={`/tin-tuc/${article.slug}`}
      className="group block overflow-hidden rounded-2xl border border-brand-border shadow-sm transition-shadow hover:shadow-md"
    >
      <div className="h-32 bg-brand-cream-dark" />
      <div className="p-4">
        <p className="text-[11px] font-bold tracking-wide text-brand-primary-dark uppercase">{category?.name}</p>
        <p className="mt-1.5 text-sm font-bold text-brand-text group-hover:text-brand-primary-dark">{article.title}</p>
        <p className="mt-2 text-xs text-brand-text-muted">{date}</p>
      </div>
    </Link>
  );
}
