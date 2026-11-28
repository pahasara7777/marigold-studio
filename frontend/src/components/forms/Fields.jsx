import { forwardRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Eye, EyeOff } from 'lucide-react';
import { cx } from '../../utils/format.js';
import { passwordStrength } from '../../validations/index.js';

const base = 'h-12 w-full rounded-[var(--radius-md)] border bg-transparent px-3.5 text-sm text-ink outline-none transition-[border-color,box-shadow] placeholder:text-muted/60 focus:border-ink focus:shadow-[0_0_0_3px_rgb(27_42_33/0.12)]';

export function Field({ label, error, hint, children, htmlFor }) {
  return (
    <div className="space-y-1.5">
      {label && <label htmlFor={htmlFor} className="text-xs font-semibold uppercase tracking-[0.14em]">{label}</label>}
      {children}
      <AnimatePresence mode="wait" initial={false}>
        {error ? (
          <motion.p key="e" role="alert" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-xs font-medium text-tomato-700">{error}</motion.p>
        ) : hint ? <p key="h" className="text-xs text-muted">{hint}</p> : null}
      </AnimatePresence>
    </div>
  );
}

export const Input = forwardRef(function Input({ label, error, hint, id, className, ...rest }, ref) {
  const fid = id || rest.name;
  return (
    <Field label={label} error={error} hint={hint} htmlFor={fid}>
      <input ref={ref} id={fid} aria-invalid={!!error} className={cx(base, error ? 'border-tomato' : 'border-sage-300', className)} {...rest} />
    </Field>
  );
});

export const Select = forwardRef(function Select({ label, error, id, children, className, ...rest }, ref) {
  const fid = id || rest.name;
  return (
    <Field label={label} error={error} htmlFor={fid}>
      <select ref={ref} id={fid} className={cx(base, 'pr-8', error ? 'border-tomato' : 'border-sage-300', className)} {...rest}>{children}</select>
    </Field>
  );
});

export const PasswordInput = forwardRef(function PasswordInput({ label, error, meter, value, ...rest }, ref) {
  const [show, setShow] = useState(false);
  const score = passwordStrength(value);
  const id = rest.name;
  return (
    <Field label={label} error={error} htmlFor={id}>
      <div className="relative">
        <input ref={ref} id={id} type={show ? 'text' : 'password'} aria-invalid={!!error} className={cx(base, 'pr-11', error ? 'border-tomato' : 'border-sage-300')} {...rest} />
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-1 top-1 grid h-9 w-9 place-items-center rounded-md text-muted hover:bg-sage-100">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={show} initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.7 }} transition={{ duration: 0.12 }}>
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </motion.span>
          </AnimatePresence>
        </button>
      </div>
      {meter && value ? (
        <div className="flex items-center gap-2 pt-1" aria-live="polite">
          <div className="flex flex-1 gap-1">{[0, 1, 2, 3].map((i) => <motion.span key={i} animate={{ backgroundColor: i < score ? (score < 3 ? '#E8412C' : '#9CAF88') : '#E0E4D5' }} className="h-1.5 flex-1 rounded-full" />)}</div>
          <span className="w-12 text-right text-xs text-muted">{['', 'Weak', 'Fair', 'Good', 'Strong'][score]}</span>
        </div>
      ) : null}
    </Field>
  );
});
