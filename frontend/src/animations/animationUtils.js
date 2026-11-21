import { useReducedMotion } from 'motion/react';

/** Returns variants that collapse to an instant state when the user prefers reduced motion. */
export function useSafeVariants(variants) {
  const reduce = useReducedMotion();
  if (!reduce) return variants;
  return Object.fromEntries(Object.keys(variants).map((k) => [k, typeof variants[k] === 'function' ? () => ({ opacity: 1 }) : { opacity: k === 'hidden' ? 0 : 1, y: 0, x: 0, scale: 1, transition: { duration: 0 } }]));
}

export const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
