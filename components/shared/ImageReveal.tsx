"use client";

import { motion } from "framer-motion";
import Image, { type ImageProps } from "next/image";
import { clipReveal } from "@/lib/animations";

type ImageRevealProps = Omit<ImageProps, "alt"> & {
  alt: string;
  className?: string;
  wrapperClassName?: string;
};

export function ImageReveal({ className, wrapperClassName, alt, ...imageProps }: ImageRevealProps) {
  return (
    <motion.div
      className={wrapperClassName}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-80px" }}
      variants={clipReveal}
    >
      <Image alt={alt} className={className} {...imageProps} />
    </motion.div>
  );
}
