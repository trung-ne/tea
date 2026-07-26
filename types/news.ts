export type NewsCategory = {
  slug: string;
  name: string;
};

export type NewsArticle = {
  slug: string;
  title: string;
  categorySlug: string;
  excerpt: string;
  content: string[];
  publishedAt: string;
};
