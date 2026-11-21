import { useMemo, useReducer, useState } from 'react';
import { Minus, Plus, Search, Trash2, Check } from 'lucide-react';
import { orderApi, peopleApi, productApi } from '../../services/index.js';
import { parseError } from '../../api/client.js';
import { useApi, useDebounced } from '../../hooks/useApi.js';
import { useToast } from '../../contexts/ToastContext.jsx';
import { cartReducer } from '../../contexts/CartContext.jsx';
import { PageTransition } from '../../components/common/Animated.jsx';
import { PageHeader } from '../../components/common/AdminBits.jsx';
import { AnimatedModal } from '../../components/modals/AnimatedModal.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { ErrorState, Skeleton } from '../../components/ui/Feedback.jsx';
import { ProductImage } from '../../components/common/ProductCard.jsx';
import { fmtMoney, cx } from '../../utils/format.js';

export default function POS() {
  const toast = useToast();
  const [q, setQ] = useState('');
  const dq = useDebounced(q);
  const products = useApi(() => productApi.list({ limit: 60, q: dq || undefined, sort: 'name' }), [dq]);
  const clients = useApi(() => peopleApi.clients({ limit: 100, sort: 'name' }), []);
  const [lines, dispatch] = useReducer(cartReducer, []);
  const [payment, setPayment] = useState('card');
  const [discount, setDiscount] = useState('');
  const [client, setClient] = useState('');
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState(null);

  const subtotal = useMemo(() => lines.reduce((s, l) => s + l.price * l.qty, 0), [lines]);
  const disc = Math.min(Math.max(0, Number(discount) || 0), subtotal);
  const total = subtotal - disc;

  const charge = async () => {
    setBusy(true);
    try {
      const res = await orderApi.posSale({ items: lines.map((l) => ({ product: l._id, qty: l.qty })), payment, discount: disc || undefined, client: client || undefined });
      setReceipt(res.data.order);
      dispatch({ type: 'clear' }); setDiscount(''); setClient('');
      products.reload();
    } catch (e) { toast.error(parseError(e).message); products.reload(); }
    finally { setBusy(false); }
  };

  return (
    <PageTransition>
      <PageHeader title="Point of sale" sub="Ring up retail sales. Stock updates instantly." />
      <div className="grid gap-6 xl:grid-cols-[1fr_24rem]">
        <div>
          <div className="relative mb-4 max-w-sm"><Search size={16} className="absolute left-3 top-3.5 text-muted" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" aria-label="Search products" className="h-11 w-full rounded-[var(--radius-md)] border border-sage-300 bg-off pl-9 pr-3 text-sm outline-none focus:border-ink" /></div>
          {products.error && !products.data ? <ErrorState error={products.error} onRetry={products.reload} /> : products.loading && !products.data ? <div className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-44" />)}</div> : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-4">
              {products.data.data.items.map((p) => (
                <button key={p._id} disabled={p.stock < 1} onClick={() => dispatch({ type: 'add', product: p, qty: 1 })} className="group rounded-[var(--radius-md)] border border-sage-300 bg-off p-2 text-left transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-50">
                  <ProductImage product={p} className="aspect-[4/3] rounded-md" />
                  <p className="mt-2 truncate text-sm font-bold">{p.name}</p>
                  <p className="flex justify-between text-sm"><span>{fmtMoney(p.price)}</span><span className={cx('text-xs', p.stock <= p.lowStockThreshold ? 'font-bold text-tomato-700' : 'text-muted')}>{p.stock} in stock</span></p>
                </button>
              ))}
            </div>
          )}
        </div>

        <aside className="h-fit space-y-4 rounded-[var(--radius-lg)] border border-sage-300 bg-off p-5 shadow-card xl:sticky xl:top-6" aria-label="Current sale">
          <h2 className="text-lg font-bold">Current sale</h2>
          {lines.length === 0 ? <p className="py-6 text-center text-sm text-muted">Tap a product to add it.</p> : (
            <ul className="divide-y divide-sage-100">
              {lines.map((l) => (
                <li key={l._id} className="flex items-center gap-2 py-2 text-sm">
                  <span className="flex-1 truncate font-semibold">{l.name}</span>
                  <button aria-label="Decrease" className="grid h-7 w-7 place-items-center rounded border border-sage-300 disabled:opacity-40" disabled={l.qty <= 1} onClick={() => dispatch({ type: 'qty', id: l._id, qty: l.qty - 1 })}><Minus size={12} /></button>
                  <b className="w-5 text-center">{l.qty}</b>
                  <button aria-label="Increase" className="grid h-7 w-7 place-items-center rounded border border-sage-300 disabled:opacity-40" disabled={l.qty >= l.stock} onClick={() => dispatch({ type: 'qty', id: l._id, qty: l.qty + 1 })}><Plus size={12} /></button>
                  <span className="w-16 text-right">{fmtMoney(l.price * l.qty)}</span>
                  <button aria-label={`Remove ${l.name}`} onClick={() => dispatch({ type: 'remove', id: l._id })} className="text-tomato-700"><Trash2 size={14} /></button>
                </li>
              ))}
            </ul>
          )}
          <label className="block text-sm font-semibold">Client (optional)
            <select value={client} onChange={(e) => setClient(e.target.value)} className="mt-1 h-10 w-full rounded-[var(--radius-md)] border border-sage-300 bg-off px-2 text-sm"><option value="">Walk-in</option>{(clients.data?.data.items || []).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select></label>
          <label className="block text-sm font-semibold">Discount ($)<input type="number" min="0" value={discount} onChange={(e) => setDiscount(e.target.value)} className="mt-1 h-10 w-full rounded-[var(--radius-md)] border border-sage-300 bg-off px-3 text-sm" /></label>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Payment method">{['card', 'cash', 'wallet'].map((m) => <button key={m} role="radio" aria-checked={payment === m} onClick={() => setPayment(m)} className={cx('h-10 rounded-[var(--radius-md)] border text-sm font-semibold capitalize', payment === m ? 'border-ink bg-ink text-off' : 'border-sage-300 hover:bg-sage-100')}>{m}</button>)}</div>
          <dl className="space-y-1 border-t border-sage-300 pt-3 text-sm"><div className="flex justify-between"><dt>Subtotal</dt><dd>{fmtMoney(subtotal)}</dd></div>{disc > 0 && <div className="flex justify-between text-tomato-700"><dt>Discount</dt><dd>−{fmtMoney(disc)}</dd></div>}<div className="flex justify-between text-xl font-extrabold"><dt>Total</dt><dd>{fmtMoney(total)}</dd></div></dl>
          <Button size="lg" className="w-full" disabled={!lines.length} loading={busy} onClick={charge}>Charge {fmtMoney(total)}</Button>
        </aside>
      </div>

      <AnimatedModal open={!!receipt} onClose={() => setReceipt(null)} title="Sale complete" width="max-w-sm">
        {receipt && <div className="space-y-3 text-sm"><p className="flex items-center gap-2 font-bold"><span className="grid h-7 w-7 place-items-center rounded-full bg-sage"><Check size={16} /></span>{receipt.number}</p>
          <ul>{receipt.items.map((l) => <li key={l.product} className="flex justify-between"><span>{l.qty} × {l.name}</span><span>{fmtMoney(l.price * l.qty)}</span></li>)}</ul>
          <p className="flex justify-between border-t border-sage-300 pt-2 text-lg font-extrabold"><span>Total</span><span>{fmtMoney(receipt.total)}</span></p>
          <Button className="w-full" onClick={() => setReceipt(null)}>New sale</Button></div>}
      </AnimatedModal>
    </PageTransition>
  );
}
