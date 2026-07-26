"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { STAGGER, staggerContainer } from "@/lib/animations";

type StaggerContainerProps = {
  children: ReactNode;
  className?: string;
  stagger?: number;
  delay?: number;
};

export function StaggerContainer({
  children,
  className,
  stagger = STAGGER.normal,
  delay = 0,
}: StaggerContainerProps) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-60px" }}
      variants={staggerContainer(stagger, delay)}
    >
      {children}
    </motion.div>
  );
}
