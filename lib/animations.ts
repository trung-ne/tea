/**
 * Hằng số animation dùng chung cho Demo Tea.
 * Mọi component phải tham chiếu các giá trị này — không hard-code duration/easing rời rạc.
 */

export const EASING = {
  smooth: [0.25, 0.46, 0.45, 0.94] as const, // ease-out tiêu chuẩn
  cinematic: [0.76, 0, 0.24, 1] as const, // dùng cho ảnh reveal, hero
  snappy: [0.4, 0, 0.2, 1] as const, // hover/tap, material-style
};

export const DURATION = {
  fast: 0.3,
  normal: 0.5,
  slow: 1.1,
  hero: 1.6,
};

export const STAGGER = {
  fast: 0.07,
  normal: 0.14,
  slow: 0.2,
};

export const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: DURATION.slow, ease: EASING.smooth },
  },
};

export const fadeIn = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { duration: DURATION.slow, ease: EASING.smooth },
  },
};

export const slideLeft = {
  hidden: { opacity: 0, x: -40 },
  show: {
    opacity: 1,
    x: 0,
    transition: { duration: DURATION.slow, ease: EASING.smooth },
  },
};

export const slideRight = {
  hidden: { opacity: 0, x: 40 },
  show: {
    opacity: 1,
    x: 0,
    transition: { duration: DURATION.slow, ease: EASING.smooth },
  },
};

/** Cinematic clip-path reveal cho ảnh */
export const clipReveal = {
  hidden: { clipPath: "inset(100% 0 0 0)" },
  show: {
    clipPath: "inset(0% 0 0 0)",
    transition: { duration: DURATION.hero, ease: EASING.cinematic },
  },
};

export const staggerContainer = (stagger: number = STAGGER.normal, delay: number = 0) => ({
  hidden: {},
  show: {
    transition: {
      staggerChildren: stagger,
      delayChildren: delay,
    },
  },
});
