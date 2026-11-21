import { useEffect, useRef } from 'react';
import { animate, motion, useInView, useReducedMotion } from 'motion/react';
import { fadeUp, container, scaleIn } from '../../animations/variants.js';
import { viewport } from '../../animations/scrollAnimations.js';
import { pageTransition, hoverLift } from '../../animations/transitions.js';

/** PageTransition: wraps a route's content. */
export const PageTransition = ({ children, className }) => (
  <motion.div {...pageTransition} className={className}>{children}</motion.div>
);

/** ScrollReveal: fades an element up when it enters the viewport. */
export const ScrollReveal = ({ children, className, delay = 0, as = 'div' }) => {
  const Comp = motion[as];
  return (
    <Comp variants={fadeUp} initial="hidden" whileInView="show" viewport={viewport} transition={{ delay }} className={className}>{children}</Comp>
  );
};

/** AnimatedSection: staggers its direct motion children on scroll. Children should use <motion.* variants={fadeUp}>. */
export const AnimatedSection = ({ children, className, as = 'section', delay = 0 }) => {
  const Comp = motion[as];
  return <Comp variants={container(delay)} initial="hidden" whileInView="show" viewport={viewport} className={className}>{children}</Comp>;
};
export const Item = ({ children, className, ...rest }) => <motion.div variants={fadeUp} className={className} {...rest}>{children}</motion.div>;

/** AnimatedCard: entrance + hover lift. */
export const AnimatedCard = ({ children, className = '', lift = true, ...rest }) => (
  <motion.div variants={scaleIn} initial="hidden" whileInView="show" viewport={viewport} whileHover={lift ? hoverLift : undefined}
    className={`rounded-[var(--radius-lg)] border border-sage-300 bg-white/50 shadow-card ${className}`} {...rest}>{children}</motion.div>
);

/** AnimatedCounter: counts up to a value once it is on screen. */
export function AnimatedCounter({ value = 0, format = (n) => Math.round(n).toLocaleString(), duration = 1.1 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!inView || !ref.current) return;
    if (reduce) { ref.current.textContent = format(value); return; }
    const c = animate(0, value, { duration, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => { if (ref.current) ref.current.textContent = format(v); } });
    return () => c.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, value]);
  return <span ref={ref}>{format(0)}</span>;
}
