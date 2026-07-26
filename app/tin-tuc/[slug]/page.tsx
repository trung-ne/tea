import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BRAND } from "@/config/brand";
import { NEWS_ARTICLES, getNewsBySlug, getRelatedNews } from "@/data/news";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { NewsCard } from "@/components/shared/NewsCard";
import { AnimatedSection } from "@/components/shared/AnimatedSection";

export function generateStaticParams() {
  return NEWS_ARTICLES.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = getNewsBySlug(slug);
  return { title: article ? `${article.title} — ${BRAND.name}` : BRAND.name };
}

export default async function NewsDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = getNewsBySlug(slug);
  if (!article) notFound();

  const related = getRelatedNews(article);
  const date = new Date(article.publishedAt).toLocaleDateString("vi-VN");

  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <Breadcrumb
        className="mb-6"
        items={[
          { label: "Trang chủ", href: "/" },
          { label: "Tin tức", href: "/tin-tuc" },
          { label: article.title },
        ]}
      />
      <AnimatedSection>
        <h1 className="text-2xl font-extrabold text-brand-text md:text-[28px]">{article.title}</h1>
        <p className="mt-2 text-sm text-brand-text-muted">{date}</p>
        <div className="mt-6 h-72 rounded-2xl bg-brand-cream-dark" />
        <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-brand-text">
          {article.content.map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </div>
      </AnimatedSection>

      {related.length > 0 ? (
        <div className="mt-14">
          <h2 className="mb-5 text-lg font-bold text-brand-text">Bài viết liên quan</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            {related.map((a) => (
              <NewsCard key={a.slug} article={a} />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
