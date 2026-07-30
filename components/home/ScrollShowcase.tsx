"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { getFeaturedProducts } from "@/data/products";
import { MiniCup } from "@/components/shared/ProductCard";

gsap.registerPlugin(ScrollTrigger);

const PRODUCTS = getFeaturedProducts();

/**
 * Tái tạo 2 hiệu ứng cuộn của koithe.com bằng GSAP + ScrollTrigger:
 * 1. Pinned horizontal-scroll — dải sản phẩm bị "pin" và trượt ngang khi cuộn dọc.
 * 2. Zoom-on-scroll — cốc trà phóng to dần khi cuộn qua khối chữ, giống .center-circle của KOI.
 * Dùng GSAP (không phải Framer Motion) vì `pin`/`scrub` là tính năng dựng sẵn của ScrollTrigger,
 * hợp với 2 kiểu hiệu ứng này hơn — xem CLAUDE.md mục "Quy ước animation".
 */
export function ScrollShowcase() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const zoomSectionRef = useRef<HTMLDivElement>(null);
  const zoomCupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (sectionRef.current && trackRef.current) {
        const getScrollDistance = () =>
          trackRef.current!.scrollWidth - sectionRef.current!.clientWidth;

        gsap.to(trackRef.current, {
          x: () => -getScrollDistance(),
          ease: "none",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top top",
            end: () => `+=${getScrollDistance()}`,
            scrub: true,
            pin: true,
            invalidateOnRefresh: true,
          },
        });
      }

      if (zoomSectionRef.current && zoomCupRef.current) {
        gsap.fromTo(
          zoomCupRef.current,
          { scale: 1, opacity: 0.5 },
          {
            scale: 5,
            opacity: 1,
            ease: "none",
            scrollTrigger: {
              trigger: zoomSectionRef.current,
              start: "top 70%",
              end: "bottom 20%",
              scrub: true,
            },
          },
        );
      }
    });

    return () => ctx.revert();
  }, []);

  return (
    <>
      <section ref={sectionRef} className="relative h-screen min-h-[420px] overflow-hidden bg-brand-primary-dark">
        <div ref={trackRef} className="flex h-full w-max items-center gap-16 px-16">
          {PRODUCTS.map((product) => (
            <div key={product.slug} className="flex flex-col items-center gap-4" style={{ width: 260 }}>
              <MiniCup size={110} />
              <p className="text-center text-lg font-bold text-white">{product.name}</p>
            </div>
          ))}
          <p className="max-w-md text-3xl font-extrabold text-white/20 uppercase">
            Cuộn tiếp để xem menu đầy đủ →
          </p>
        </div>
      </section>

      <section ref={zoomSectionRef} className="relative flex min-h-[70vh] items-center justify-center overflow-hidden bg-brand-cream">
        <div ref={zoomCupRef} className="absolute z-0">
          <MiniCup size={90} />
        </div>
        <p className="relative z-10 max-w-lg px-6 text-center text-2xl font-extrabold text-brand-text md:text-3xl">
          Mỗi ly trà là một khoảnh khắc nghỉ ngơi đúng nghĩa.
        </p>
      </section>
    </>
  );
}
