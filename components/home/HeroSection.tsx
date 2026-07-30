"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { BRAND } from "@/config/brand";
import { CharReveal } from "@/components/shared/CharReveal";
import { DURATION, EASING } from "@/lib/animations";
import { MiniCup } from "@/components/shared/ProductCard";

/** Hero: panel xanh đậm bên trái (chữ) + nền SÁNG (kem) bên phải — cố tình không tô xanh toàn bộ
 * hero để tránh "đặc màu", đồng thời dùng cốc nhiều tông màu (hồng/cam/vàng/kem/xanh) thay cho
 * 1 màu xanh, mô phỏng hiệu ứng "nhiều ly trà nhiều màu" của nguồn tham chiếu mà không dùng lại
 * ảnh/mascot gốc. */
export function HeroSection() {
  return (
    <section className="relative min-h-[480px] overflow-hidden bg-brand-cream">
      <div
        className="absolute inset-0 bg-brand-primary-dark"
        style={{ clipPath: "polygon(0 0, 46% 0, 32% 100%, 0 100%)" }}
      />
      <div className="absolute inset-y-0 left-[30%] right-0 z-0">
        <span
          className="absolute bottom-0 left-0 h-full w-[55%] bg-brand-primary-light/15"
          style={{ clipPath: "polygon(0 100%, 38% 15%, 70% 100%)" }}
        />
        <span
          className="absolute bottom-0 left-[20%] h-[78%] w-[50%] bg-brand-primary-light/20"
          style={{ clipPath: "polygon(0 100%, 45% 0, 100% 100%)" }}
        />
        <span
          className="absolute bottom-0 left-[55%] h-[60%] w-[45%] bg-brand-primary-light/15"
          style={{ clipPath: "polygon(0 100%, 50% 10%, 100% 100%)" }}
        />
      </div>

      <div className="relative z-10 mx-auto flex min-h-[480px] max-w-7xl flex-col items-center gap-10 px-6 py-16 md:flex-row">
        <div className="flex-1 text-white">
          <div className="mb-7 flex items-center gap-2.5 text-base font-extrabold">
            <span className="flex h-8.5 w-8.5 items-center justify-center rounded-full bg-white text-[13px] font-extrabold text-brand-primary-dark">
              {BRAND.logo.mark}
            </span>
            {BRAND.name.toUpperCase()}
          </div>
          <p className="text-xs font-bold tracking-[0.08em] text-white/85 uppercase">Nhượng quyền trà sữa</p>
          <CharReveal
            text={BRAND.tagline}
            as="h1"
            mountBased
            charDelay={0.035}
            className="mt-3.5 text-4xl font-extrabold uppercase leading-tight md:text-5xl"
          />
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: DURATION.slow, ease: EASING.smooth, delay: 0.6 }}
            className="mt-4 max-w-md text-[15px] text-white/90"
          >
            {BRAND.name} mang đến trải nghiệm trà sữa độc quyền công thức, đồng hành cùng{" "}
            {BRAND.stats.storesCount}+ cửa hàng trên toàn quốc.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: DURATION.slow, ease: EASING.smooth, delay: 0.8 }}
            className="mt-7 flex flex-wrap gap-3.5"
          >
            <Link
              href="/san-pham"
              className="rounded-full bg-white px-6 py-3 text-sm font-bold text-brand-primary-dark"
            >
              Xem menu
            </Link>
            <Link
              href="/nhuong-quyen"
              className="rounded-full border-2 border-white px-6 py-3 text-sm font-bold text-white"
            >
              Đăng ký nhượng quyền
            </Link>
          </motion.div>
        </div>

        <div className="flex flex-1 items-end justify-center gap-5">
          <MiniCup size={78} tone="pink" />
          <MiniCup size={104} tone="orange" />
          <MiniCup size={118} tone="yellow" />
          <MiniCup size={96} tone="cream" />
          <MiniCup size={70} tone="green" />
        </div>
      </div>
    </section>
  );
}
