import { NEWS_ARTICLES } from "@/data/news";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { NewsCard } from "@/components/shared/NewsCard";
import { StaggerContainer } from "@/components/shared/StaggerContainer";
import { StaggerItem } from "@/components/shared/StaggerItem";

export function NewsPreview() {
  const articles = NEWS_ARTICLES.slice(0, 4);

  return (
    <section className="mx-auto max-w-7xl px-6 py-16">
      <SectionHeader eyebrow="Blog" title="Tin tức mới nhất" />
      <StaggerContainer className="grid grid-cols-2 gap-5 md:grid-cols-4">
        {articles.map((article) => (
          <StaggerItem key={article.slug}>
            <NewsCard article={article} />
          </StaggerItem>
        ))}
      </StaggerContainer>
    </section>
  );
}
