export type ProductCategory = {
  slug: string;
  name: string;
  order: number;
};

export type Product = {
  slug: string;
  name: string;
  categorySlug: string;
  price: number;
  shortDescription: string;
  featured?: boolean;
};
