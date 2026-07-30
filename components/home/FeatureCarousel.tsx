"use client";

import { useCallback } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { MiniCup, type CupTone } from "@/components/shared/ProductCard";

const FEATURES: { title: string; description: string; tone: CupTone }[] = [
  { title: "Hương trà thượng hạng", description: "Trà nguyên chất tuyển chọn, ướp hương tự nhiên.", tone: "green" },
  { title: "Dịch vụ tận tâm", description: "Đội ngũ pha chế chuẩn hoá tại mọi cửa hàng.", tone: "orange" },
  { title: "Trân châu handmade mỗi ngày", description: "Nấu mới liên tục trong ngày, không để tủ lạnh lâu.", tone: "cream" },
  { title: "Trà sữa vàng óng đặc trưng", description: "Công thức trà sữa nướng signature làm nên tên tuổi.", tone: "yellow" },
];

/** Carousel 4 điểm nổi bật — lấy cảm hứng bố cục feature carousel của koithe.com. */
export function FeatureCarousel() {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true, align: "start" });

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi]);

  return (
    <section className="mx-auto max-w-7xl px-6 py-16">
      <SectionHeader eyebrow="Trải nghiệm" title="Điều làm nên Demo Tea" />
      <div className="relative">
        <div className="overflow-hidden" ref={emblaRef}>
          <div className="flex gap-4">
            {FEATURES.map((feature) => (
              <div key={feature.title} className="min-w-0 flex-[0_0_82%] sm:flex-[0_0_46%] md:flex-[0_0_31%]">
                <div className="flex h-64 flex-col justify-between rounded-2xl border border-brand-border bg-gradient-to-b from-[#FBF9F2] to-brand-cream-dark p-6">
                  <MiniCup size={56} tone={feature.tone} />
                  <div>
                    <h3 className="text-lg font-bold text-brand-text">{feature.title}</h3>
                    <p className="mt-1.5 text-[13px] text-brand-text-muted">{feature.description}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <button
          type="button"
          aria-label="Xem trước"
          onClick={scrollPrev}
          className="absolute top-1/2 left-0 flex h-10 w-10 -translate-x-4 -translate-y-1/2 items-center justify-center rounded-full border border-brand-border bg-white shadow-md"
        >
          <ChevronLeft className="h-5 w-5 text-brand-primary" />
        </button>
        <button
          type="button"
          aria-label="Xem tiếp"
          onClick={scrollNext}
          className="absolute top-1/2 right-0 flex h-10 w-10 -translate-y-1/2 translate-x-4 items-center justify-center rounded-full border border-brand-border bg-white shadow-md"
        >
          <ChevronRight className="h-5 w-5 text-brand-primary" />
        </button>
      </div>
    </section>
  );
}
