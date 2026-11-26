import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Minus, Plus, RotateCcw, ShieldCheck, ShoppingBag, Truck } from 'lucide-react';
import { productApi } from '../../services/index.js';
import { useApi } from '../../hooks/useApi.js';
import { useCart } from '../../contexts/CartContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { ProductCard, ProductImage, WishlistButton } from '../../components/common/ProductCard.jsx';
import { PageTransition } from '../../components/common/Animated.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Badge, ErrorState, Skeleton } from '../../components/ui/Feedback.jsx';
import { fmtMoney } from '../../utils/format.js';
import NotFound from '../NotFound.jsx';

export default function ProductPage() {
  const { slug } = useParams();
  const state = useApi(() => productApi.get(slug), [slug]);
  const related = useApi(() => (state.data ? productApi.list({ category: state.data.data.product.category, limit: 5 }) : Promise.resolve(null)), [state.data?.data.product._id]);
  const { add } = useCart();
  const toast = useToast();
  const [qty, setQty] = useState(1);

  if (state.loading && !state.data) return <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 md:grid-cols-2"><Skeleton className="aspect-square" /><div className="space-y-4"><Skeleton className="h-6 w-1/3" /><Skeleton className="h-10 w-4/5" /><Skeleton className="h-24" /></div></div>;
  if (state.error?.status === 404) return <NotFound />;
  if (state.error && !state.data) return <div className="mx-auto max-w-xl px-4 py-16"><ErrorState error={state.error} onRetry={state.reload} /></div>;

  const p = state.data.data.product;
  const out = p.stock < 1;
  const sale = p.compareAtPrice > p.price;
  const others = (related.data?.data.items || []).filter((x) => x._id !== p._id).slice(0, 4);

  return (
    <PageTransition className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <nav aria-label="Breadcrumb" className="mb-8 text-xs uppercase tracking-[0.14em] text-muted"><Link to="/shop" className="hover:underline">Shop</Link> / <Link to={`/shop?category=${p.category}`} className="hover:underline">{p.category}</Link> / <span className="text-ink">{p.name}</span></nav>
      <div className="grid gap-12 md:grid-cols-2 lg:gap-20">
        <div className="group relative"><ProductImage product={p} className="aspect-[4/5] rounded-[var(--radius-lg)]" /><WishlistButton id={p._id} className="absolute right-4 top-4" /></div>
        <div className="space-y-5">
          <p className="eyebrow">{p.brand}</p>
          <h1 className="text-4xl leading-tight sm:text-5xl">{p.name}</h1>
          <p className="flex items-baseline gap-3"><span className="font-display text-3xl">{fmtMoney(p.price)}</span>{sale && <><s className="text-muted">{fmtMoney(p.compareAtPrice)}</s><Badge tone="tomato">Save {fmtMoney(p.compareAtPrice - p.price)}</Badge></>}</p>
          <p className="text-lg leading-relaxed text-muted">{p.description}</p>
          <p className="text-sm font-semibold">{out ? <span className="text-tomato-700">Sold out</span> : p.stock <= p.lowStockThreshold ? <span className="text-tomato-700">Only {p.stock} left</span> : <span className="inline-flex items-center gap-1.5 text-sage-700"><span className="h-1.5 w-1.5 rounded-full bg-sage-700" />In stock</span>}</p>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex h-12 items-center rounded-[var(--radius-md)] border border-sage-300" role="group" aria-label="Quantity">
              <button className="grid h-12 w-11 place-items-center disabled:opacity-40" disabled={qty <= 1} onClick={() => setQty((q) => q - 1)} aria-label="Decrease"><Minus size={16} /></button>
              <span className="w-8 text-center font-bold" aria-live="polite">{qty}</span>
              <button className="grid h-12 w-11 place-items-center disabled:opacity-40" disabled={qty >= p.stock} onClick={() => setQty((q) => q + 1)} aria-label="Increase"><Plus size={16} /></button>
            </div>
            <Button size="lg" disabled={out} icon={ShoppingBag} className="flex-1 sm:min-w-56 sm:flex-none" onClick={() => { add(p, qty); toast.success(`${qty} × ${p.name} added to cart`); }}>Add to cart</Button>
          </div>
          <ul className="space-y-2 border-t border-sage-300 pt-5 text-sm text-muted"><li className="flex items-center gap-2"><Truck size={16} /> Free shipping over $60. Tracked delivery.</li><li className="flex items-center gap-2"><RotateCcw size={16} /> 30-day returns on unopened products</li><li className="flex items-center gap-2"><ShieldCheck size={16} /> Salon-tested formulas</li></ul><details className="group border-y border-sage-300 py-4"><summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold uppercase tracking-[0.14em]">Shipping &amp; returns<span className="text-xl transition-transform group-open:rotate-45" aria-hidden="true">+</span></summary><p className="mt-3 text-sm text-muted">Most orders arrive in 2 to 4 working days. Unopened products can be returned within 30 days.</p></details>
        </div>
      </div>
      {others.length > 0 && <section className="mt-16"><h2 className="mb-8 border-b border-sage-300 pb-4 text-3xl">You may also like</h2><div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">{others.map((x) => <ProductCard key={x._id} product={x} />)}</div></section>}
    </PageTransition>
  );
}
