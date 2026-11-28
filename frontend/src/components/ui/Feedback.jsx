import { motion } from 'motion/react';
import { AlertTriangle, Inbox, Loader2, RefreshCw } from 'lucide-react';
import { cx } from '../../utils/format.js';
import { Button } from './Button.jsx';

export const Skeleton = ({ className }) => <div className={cx('skeleton', className)} aria-hidden="true" />;

/** LoadingAnimation: inline loader used for page-level waits. */
export const LoadingAnimation = ({ label = 'Loading' }) => (
  <div className="flex items-center justify-center gap-3 py-16 text-muted" role="status">
    <Loader2 className="animate-spin text-tomato" size={22} /> <span className="text-sm font-medium">{label}…</span>
  </div>
);

export const EmptyState = ({ title = 'Nothing here yet', text, action }) => (
  <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center gap-3 rounded-[var(--radius-lg)] border border-dashed border-sage-300 px-6 py-14 text-center">
    <span className="grid h-12 w-12 place-items-center rounded-full bg-sage-100"><Inbox size={22} /></span>
    <h3 className="font-display text-xl">{title}</h3>
    {text && <p className="max-w-sm text-sm text-muted">{text}</p>}
    {action}
  </motion.div>
);

export const ErrorState = ({ error, onRetry }) => (
  <div role="alert" className="flex flex-col items-center gap-3 rounded-[var(--radius-lg)] border border-tomato/40 bg-tomato-50 px-6 py-12 text-center">
    <AlertTriangle className="text-tomato" size={26} />
    <p className="font-semibold">{error?.message || 'Something went wrong'}</p>
    {onRetry && <Button variant="outline" size="sm" icon={RefreshCw} onClick={onRetry}>Try again</Button>}
  </div>
);

/** One component that gives every page the same loading / error / empty handling. */
export function StateView({ state, empty, skeleton, children, isEmpty }) {
  const { data, loading, error, reload } = state;
  if (loading && !data) return skeleton || <LoadingAnimation />;
  if (error && !data) return <ErrorState error={error} onRetry={reload} />;
  if (data && isEmpty?.(data)) return empty;
  return children(data);
}

const tones = {
  sage: 'bg-sage-100 text-sage-700',
  tomato: 'bg-tomato-100 text-tomato-700',
  ink: 'bg-ink text-off',
  off: 'bg-sage-50 text-muted',
};
export const Badge = ({ tone = 'off', children, className }) => (
  <span className={cx('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize', tones[tone], className)}>{children}</span>
);

export const statusTone = (s) =>
  ({ paid: 'sage', completed: 'sage', delivered: 'sage', checked_in: 'sage', in_service: 'ink', pending: 'tomato', cancelled: 'tomato', no_show: 'tomato', shipped: 'ink', packed: 'ink' })[s] || 'off';
