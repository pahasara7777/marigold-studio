import { duration, ease } from './motionConfig.js';

export const pageTransition = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0, transition: { duration: duration.base, ease } },
  exit: { opacity: 0, y: -6, transition: { duration: duration.fast } },
};
export const modalTransition = {
  overlay: { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } },
  panel: {
    initial: { opacity: 0, y: 16, scale: 0.98 },
    animate: { opacity: 1, y: 0, scale: 1, transition: { duration: duration.base, ease } },
    exit: { opacity: 0, y: 8, scale: 0.98, transition: { duration: duration.fast } },
  },
};
export const tap = { scale: 0.97 };
export const hoverLift = { y: -3, transition: { duration: duration.fast } };
