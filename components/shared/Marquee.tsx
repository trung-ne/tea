"use client";

import { motion } from "framer-motion";

type MarqueeProps = {
  text: string;
  /** Giây cho một vòng lặp — số nhỏ hơn = chạy nhanh hơn */
  duration?: number;
  className?: string;
};

/** Dải chữ chạy ngang liên tục — lấy cảm hứng từ marquee section của koithe.com. */
export function Marquee({ text, duration = 19, className }: MarqueeProps) {
  const repeated = Array.from({ length: 6 }, () => text).join("  •  ");

  return (
    <div className={className ?? "overflow-hidden bg-brand-primary-dark py-3"}>
      <motion.div
        className="flex w-max whitespace-nowrap text-sm font-bold tracking-wide text-white/90 uppercase"
        animate={{ x: ["0%", "-50%"] }}
        transition={{ duration, ease: "linear", repeat: Infinity }}
      >
        <span className="pr-8">{repeated}</span>
        <span className="pr-8">{repeated}</span>
      </motion.div>
    </div>
  );
}
