// Michelin Editorial Minimalism Motion Config
// GPU-only (transform, opacity). Respects <MotionConfig reducedMotion="user">.

export const EDITORIAL_EASE = [0.22, 1, 0.36, 1];

export const VIEWPORT_ONCE = {
  once: true,
  amount: 0.12,
};

export const pageTransition = {
  initial: { opacity: 0 },
  animate: {
    opacity: 1,
    transition: { duration: 0.2, ease: EDITORIAL_EASE },
  },
  exit: {
    opacity: 0,
    transition: { duration: 0.14, ease: EDITORIAL_EASE },
  },
};

export const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.38, ease: EDITORIAL_EASE },
  },
};

export const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
};

export const staggerItem = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.32, ease: EDITORIAL_EASE },
  },
};

export const dropdownVariants = {
  hidden: {
    opacity: 0,
    scaleY: 0.35,
    scaleX: 0.8,
    y: -10,
  },
  visible: {
    opacity: 1,
    scaleY: 1,
    scaleX: 1,
    y: 0,
    transition: {
      type: 'spring',
      stiffness: 420,
      damping: 24,
      mass: 0.7,
      staggerChildren: 0.03,
      delayChildren: 0.04,
    },
  },
  exit: {
    opacity: 0,
    scaleY: 0.55,
    scaleX: 0.88,
    y: -8,
    transition: {
      duration: 0.16,
      ease: EDITORIAL_EASE,
    },
  },
};

export const dropdownItemVariants = {
  hidden: { opacity: 0, y: -4 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.18, ease: EDITORIAL_EASE },
  },
};

export const drawerVariants = {
  hidden: { x: '100%' },
  visible: {
    x: 0,
    transition: { duration: 0.25, ease: EDITORIAL_EASE },
  },
  exit: {
    x: '100%',
    transition: { duration: 0.2, ease: EDITORIAL_EASE },
  },
};
