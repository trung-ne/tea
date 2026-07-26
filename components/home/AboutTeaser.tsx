import Link from "next/link";
import { BRAND } from "@/config/brand";
import { AnimatedSection } from "@/components/shared/AnimatedSection";

export function AboutTeaser() {
  return (
    <section className="mx-auto flex max-w-7xl flex-col items-center gap-12 px-6 py-16 md:flex-row">
      <AnimatedSection direction="left" className="flex-1">
        <div className="h-70 rounded-2xl bg-brand-cream-dark" style={{ height: 280 }} />
      </AnimatedSection>
      <AnimatedSection direction="right" delay={0.15} className="flex-1">
        <p className="text-xs font-bold tracking-[0.08em] text-brand-primary-dark uppercase">Về chúng tôi</p>
        <h2 className="mt-2 text-2xl font-extrabold text-brand-text md:text-[26px]">
          Thương hiệu trà sữa chính hãng
        </h2>
        <p className="mt-4 text-sm leading-relaxed text-brand-text-muted">
          {BRAND.name} mang đến trải nghiệm thức uống độc đáo, công thức riêng biệt, cùng dịch vụ
          khách hàng tận tâm tại mọi cửa hàng.
        </p>
        <Link
          href="/ve-chung-toi"
          className="mt-5 inline-block rounded-full border-2 border-brand-primary px-6 py-2.5 text-sm font-bold text-brand-primary"
        >
          Xem thêm
        </Link>
      </AnimatedSection>
    </section>
  );
}
