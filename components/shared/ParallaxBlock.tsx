"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import { useRef, type ReactNode } from "react";

type ParallaxBlockProps = {
  children: ReactNode;
  className?: string;
  /** Biên độ trôi dọc khi cuộn (px) */
  offset?: number;
};

/** Khối trang trí trôi nhẹ theo scroll — dùng khi chưa có ảnh thật để đưa vào ParallaxImageReveal. */
export function ParallaxBlock({ children, className, offset = 30 }: ParallaxBlockProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [-offset, offset]);

  return (
    <div ref={ref} className={className} style={{ overflow: "hidden" }}>
      <motion.div style={{ y, height: "100%" }}>{children}</motion.div>
    </div>
  );
}
