import Link from "next/link";
import { BRAND } from "@/config/brand";
import { AnimatedSection } from "@/components/shared/AnimatedSection";
import { CharReveal } from "@/components/shared/CharReveal";

/** Section kể chuyện thương hiệu ngay trên trang chủ — bổ sung so với bản gốc yihetang
 * (vốn khá tĩnh), tham khảo nhịp điệu OriginSection của pho-restaurant. */
export function OriginSection() {
  return (
    <section className="relative overflow-hidden bg-[#0b2412] py-24 text-center text-white">
      <div className="mx-auto max-w-2xl px-6">
        <AnimatedSection>
          <p className="mb-6 text-xs font-bold tracking-[0.28em] text-brand-gold uppercase">Câu chuyện thương hiệu</p>
        </AnimatedSection>

        <CharReveal
          text={`Vì sao ${BRAND.name} ra đời`}
          as="h2"
          charDelay={0.03}
          className="text-3xl font-light uppercase tracking-wide md:text-4xl"
        />

        <AnimatedSection delay={0.2}>
          <p className="mt-8 text-base leading-relaxed text-white/70 italic">
            Bắt đầu từ một công thức trà sữa đơn giản, {BRAND.name} theo đuổi triết lý: mỗi ly trà
            là một khoảnh khắc nghỉ ngơi đúng nghĩa — bất kể đó là mấy giờ.
          </p>
        </AnimatedSection>

        <AnimatedSection delay={0.35}>
          <Link
            href="/ve-chung-toi"
            className="mt-8 inline-block border-b border-white/30 pb-0.5 text-xs font-semibold tracking-[0.15em] text-white/60 uppercase hover:border-white hover:text-white"
          >
            Tìm hiểu thêm
          </Link>
        </AnimatedSection>
      </div>
    </section>
  );
}
