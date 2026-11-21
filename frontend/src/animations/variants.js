import { duration, ease, stagger } from './motionConfig.js';

export const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: duration.slow, ease } },
};
export const fadeIn = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: duration.base } } };
export const scaleIn = {
  hidden: { opacity: 0, scale: 0.96 },
  show: { opacity: 1, scale: 1, transition: { duration: duration.base, ease } },
};
export const container = (delay = 0) => ({ hidden: {}, show: { transition: { staggerChildren: stagger, delayChildren: delay } } });
export const slideRight = {
  hidden: { x: '100%' },
  show: { x: 0, transition: { duration: duration.base, ease } },
  exit: { x: '100%', transition: { duration: duration.fast } },
};
export const dropdown = {
  hidden: { opacity: 0, y: -6, scale: 0.98 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: duration.fast, ease } },
  exit: { opacity: 0, y: -6, transition: { duration: 0.1 } },
};
export const rowIn = (i = 0) => ({ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0, transition: { duration: duration.base, ease, delay: Math.min(i, 12) * 0.03 } } });
export const headline = {
  hidden: { opacity: 0, y: '60%' },
  show: (i = 0) => ({ opacity: 1, y: 0, transition: { duration: 0.7, ease, delay: 0.08 * i } }),
};
