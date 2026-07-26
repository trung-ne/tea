import { cn } from "@/lib/utils";
import { AnimatedSection } from "@/components/shared/AnimatedSection";

type SectionHeaderProps = {
  eyebrow: string;
  title: string;
  description?: string;
  align?: "center" | "left";
  className?: string;
};

export function SectionHeader({ eyebrow, title, description, align = "center", className }: SectionHeaderProps) {
  return (
    <AnimatedSection
      className={cn(
        "mx-auto mb-9 max-w-xl",
        align === "center" ? "text-center" : "mr-auto ml-0 text-left",
        className,
      )}
    >
      <p className="text-xs font-bold tracking-[0.08em] text-brand-primary-dark uppercase">{eyebrow}</p>
      <h2 className="mt-2 text-2xl font-extrabold text-brand-text md:text-[28px]">{title}</h2>
      {description ? <p className="mt-2 text-sm text-brand-text-muted">{description}</p> : null}
    </AnimatedSection>
  );
}
