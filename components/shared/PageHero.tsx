import { Breadcrumb, type BreadcrumbItem } from "@/components/shared/Breadcrumb";
import { CharReveal } from "@/components/shared/CharReveal";

type PageHeroProps = {
  eyebrow: string;
  title: string;
  breadcrumb: BreadcrumbItem[];
};

/** Header dùng chung cho các trang con (không phải trang chủ): tiêu đề + breadcrumb nhất quán. */
export function PageHero({ eyebrow, title, breadcrumb }: PageHeroProps) {
  return (
    <div className="bg-brand-cream px-6 py-14">
      <div className="mx-auto max-w-6xl">
        <Breadcrumb items={breadcrumb} className="mb-4" />
        <p className="text-xs font-bold tracking-[0.08em] text-brand-primary-dark uppercase">{eyebrow}</p>
        <CharReveal
          text={title}
          as="h1"
          mountBased
          charDelay={0.03}
          className="mt-2 text-3xl font-extrabold text-brand-text md:text-4xl"
        />
      </div>
    </div>
  );
}
