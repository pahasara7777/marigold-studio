import { forwardRef } from 'react';
import { motion } from 'motion/react';
import { Loader2 } from 'lucide-react';
import { cx } from '../../utils/format.js';
import { tap } from '../../animations/transitions.js';

const variants = {
  primary: 'bg-tomato text-off hover:bg-tomato-700',
  dark: 'bg-ink text-off hover:bg-muted',
  sage: 'bg-sage text-ink hover:bg-sage-300',
  outline: 'border border-sage-300 bg-off text-ink hover:bg-sage-100',
  ghost: 'text-ink hover:bg-sage-100',
};
const sizes = { sm: 'h-9 px-3 text-sm', md: 'h-11 px-5 text-sm', lg: 'h-12 px-7 text-base' };

/** AnimatedButton: press feedback, loading state, consistent variants. */
export const Button = forwardRef(function Button({ variant = 'primary', size = 'md', loading, disabled, className, children, icon: Icon, ...rest }, ref) {
  return (
    <motion.button
      ref={ref}
      whileTap={disabled || loading ? undefined : tap}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx('inline-flex items-center justify-center gap-2 rounded-[var(--radius-md)] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50', variants[variant], sizes[size], className)}
      {...rest}
    >
      {loading ? <Loader2 size={16} className="animate-spin" /> : Icon ? <Icon size={16} /> : null}
      {children}
    </motion.button>
  );
});
export const AnimatedButton = Button;
