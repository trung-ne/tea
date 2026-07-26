"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import Image, { type ImageProps } from "next/image";
import { useRef } from "react";
import { clipReveal } from "@/lib/animations";

type ParallaxImageRevealProps = Omit<ImageProps, "alt"> & {
  alt: string;
  className?: string;
  wrapperClassName?: string;
  /** Biên độ trôi theo chiều dọc khi cuộn (px) */
  offset?: number;
};

export function ParallaxImageReveal({
  className,
  wrapperClassName,
  alt,
  offset = 40,
  ...imageProps
}: ParallaxImageRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [-offset, offset]);

  return (
    <motion.div
      ref={ref}
      className={wrapperClassName}
      style={{ overflow: "hidden" }}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-80px" }}
      variants={clipReveal}
    >
      <motion.div style={{ y }}>
        <Image alt={alt} className={className} {...imageProps} />
      </motion.div>
    </motion.div>
  );
}
