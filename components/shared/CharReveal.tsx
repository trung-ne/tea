"use client";

import { motion } from "framer-motion";
import { EASING } from "@/lib/animations";

type CharRevealProps = {
  text: string;
  as?: "h1" | "h2" | "h3";
  className?: string;
  delay?: number;
  charDelay?: number;
  /** Chạy khi mount thay vì khi cuộn tới — dùng cho phần tử ngay trên màn hình đầu (hero) */
  mountBased?: boolean;
};

export function CharReveal({
  text,
  as: Tag = "h2",
  className,
  delay = 0,
  charDelay = 0.045,
  mountBased = false,
}: CharRevealProps) {
  return (
    <Tag className={className}>
      {text.split("").map((char, i) => {
        const transition = {
          duration: 1.0,
          ease: EASING.cinematic,
          delay: delay + i * charDelay,
        };
        return (
          <span key={i} style={{ display: "inline-block", overflow: "hidden", lineHeight: "1.15" }}>
            {mountBased ? (
              <motion.span
                style={{ display: "inline-block" }}
                initial={{ y: "105%" }}
                animate={{ y: 0 }}
                transition={transition}
              >
                {char === " " ? " " : char}
              </motion.span>
            ) : (
              <motion.span
                style={{ display: "inline-block" }}
                initial={{ y: "105%" }}
                whileInView={{ y: 0 }}
                viewport={{ once: true }}
                transition={transition}
              >
                {char === " " ? " " : char}
              </motion.span>
            )}
          </span>
        );
      })}
    </Tag>
  );
}
