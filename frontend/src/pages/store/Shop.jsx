import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { productApi } from '../../services/index.js';
import { useApi, useDebounced } from '../../hooks/useApi.js';
import { ProductCard, ProductSkeleton } from '../../components/common/ProductCard.jsx';
import { PageTransition } from '../../components/common/Animated.jsx';
import { EmptyState, ErrorState } from '../../components/ui/Feedback.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { container } from '../../animations/variants.js';
import { cx } from '../../utils/format.js';

const CATS = ['All', 'Hair', 'Skin', 'Nails', 'Body', 'Tools', 'Gifts'];
const SORTS = [['-createdAt', 'Newest'], ['price', 'Price: low to high'], ['-price', 'Price: high to low'], ['name', 'Name']];

export default function Shop() {
  const [sp, setSp] = useSearchParams();
  const [q, setQ] = useState(sp.get('q') || '');
  const dq = useDebounced(q, 350);
  const category = sp.get('category') || 'All';
  const sort = sp.get('sort') || '-createdAt';
  const [page, setPage] = useState(1);
  const [maxPrice, setMax] = useState('');

  const set = (k, v) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); setSp(n, { replace: true }); setPage(1); };
  const params = { limit: 12 * page, sort, ...(category !== 'All' && { category }), ...(dq && { q: dq }), ...(maxPrice && { maxPrice }) };
  const state = useApi(() => productApi.list(params), [category, sort, dq, page, maxPrice]);
  const items = state.data?.data.items || [];
  const total = state.data?.meta?.total ?? 0;

  return (
    <PageTransition className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="relative mb-2 overflow-hidden rounded-[var(--radius-lg)] bg-ink text-off">
        <img src="/images/n13.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-60" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-ink/85 to-transparent" />
        <div className="relative px-6 py-10 sm:px-10 sm:py-14"><p className="eyebrow text-sage">The collection</p><h1 className="mt-1 text-5xl">Shop</h1><p className="mt-1 text-sage-300">Professional care for hair, skin and nails.</p></div>
      </div>

      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="hide-scroll flex gap-2 overflow-x-auto" role="tablist" aria-label="Categories">
          {CATS.map((c) => (
            <button key={c} role="tab" aria-selected={category === c} onClick={() => set('category', c === 'All' ? '' : c)} className={cx('relative h-10 shrink-0 px-4 text-xs font-semibold uppercase tracking-[0.14em]', category === c ? 'text-off' : 'hover:bg-sage-100')}>
              {category === c && <motion.span layoutId="shop-cat" className="absolute inset-0 rounded-[var(--radius-md)] bg-ink" />}<span className="relative">{c}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-1 flex-wrap items-center gap-2 lg:justify-end">
          <div className="relative min-w-48 flex-1 lg:max-w-xs"><Search size={16} className="absolute left-3 top-3.5 text-muted" /><input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search products" aria-label="Search products" className="h-11 w-full rounded-[var(--radius-md)] border border-ink/20 bg-transparent pl-9 pr-3 text-sm outline-none focus:border-ink" /></div>
          <label className="flex items-center gap-2 text-sm font-semibold"><SlidersHorizontal size={16} /><span className="sr-only">Sort by</span>
            <select value={sort} onChange={(e) => set('sort', e.target.value)} className="h-11 rounded-[var(--radius-md)] border border-ink/20 bg-transparent px-3 text-sm">{SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          <label className="flex items-center gap-2 text-sm font-semibold">Max <input type="number" min="0" value={maxPrice} onChange={(e) => { setMax(e.target.value); setPage(1); }} placeholder="Any" className="h-11 w-24 rounded-[var(--radius-md)] border border-ink/20 bg-transparent px-3 text-sm" aria-label="Maximum price" /></label>
        </div>
      </div>

      <div className="mt-8" aria-live="polite">
        {state.error && !state.data ? <ErrorState error={state.error} onRetry={state.reload} /> :
          state.loading && !state.data ? <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <ProductSkeleton key={i} />)}</div> :
          items.length === 0 ? <EmptyState title="No products found" text="Try a different category or clear the search." action={<Button variant="outline" onClick={() => { setQ(''); setMax(''); setSp({}); }}>Clear filters</Button>} /> : (
            <>
              <p className="eyebrow mb-6">{total} product{total === 1 ? '' : 's'}</p>
              <AnimatePresence mode="popLayout">
                <motion.div key={category + sort + dq} variants={container()} initial="hidden" animate="show" className={cx('grid grid-cols-2 gap-x-5 gap-y-10 transition-opacity md:grid-cols-3 lg:grid-cols-4', state.loading && 'opacity-60')}>
                  {items.map((p) => <ProductCard key={p._id} product={p} />)}
                </motion.div>
              </AnimatePresence>
              {items.length < total && <div className="mt-10 text-center"><Button variant="outline" loading={state.loading} onClick={() => setPage((p) => p + 1)}>Show more products</Button></div>}
            </>
          )}
      </div>
    </PageTransition>
  );
}
