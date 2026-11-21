import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { rowIn } from '../../animations/variants.js';
import { Button } from '../ui/Button.jsx';
import { EmptyState, ErrorState, Skeleton } from '../ui/Feedback.jsx';

/** Responsive table: scrolls horizontally inside its card, animated rows, built-in loading / error / empty states. */
export function DataTable({ columns, rows, state, empty = 'No records found', rowKey = (r) => r._id }) {
  if (state?.error && !rows?.length) return <ErrorState error={state.error} onRetry={state.reload} />;
  if (state?.loading && !rows?.length) return <div className="space-y-2">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-12" />)}</div>;
  if (!rows?.length) return <EmptyState title={empty} />;
  return (
    <div className="overflow-x-auto rounded-[var(--radius-lg)] border border-sage-300 bg-off shadow-card">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="border-b border-sage-300 bg-sage-100 text-xs uppercase tracking-wide text-muted">
          <tr>{columns.map((c) => <th key={c.header} scope="col" className={`px-4 py-3 font-bold ${c.className || ''}`}>{c.header}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <motion.tr key={rowKey(r)} variants={rowIn(i)} initial="hidden" animate="show" className="border-b border-sage-100 last:border-0 hover:bg-sage-50">
              {columns.map((c) => <td key={c.header} className={`px-4 py-3 ${c.className || ''}`}>{c.cell(r)}</td>)}
            </motion.tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Pagination({ meta, page, onPage }) {
  if (!meta || meta.pages <= 1) return null;
  return (
    <div className="mt-4 flex items-center justify-between text-sm">
      <span className="text-muted">Page {page} of {meta.pages} · {meta.total} records</span>
      <div className="flex gap-2"><Button size="sm" variant="outline" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page"><ChevronLeft size={16} /></Button><Button size="sm" variant="outline" disabled={page >= meta.pages} onClick={() => onPage(page + 1)} aria-label="Next page"><ChevronRight size={16} /></Button></div>
    </div>
  );
}
