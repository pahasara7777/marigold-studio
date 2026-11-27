import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { useCart } from '../../contexts/CartContext.jsx';
import { PageTransition } from '../../components/common/Animated.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { EmptyState } from '../../components/ui/Feedback.jsx';
import { ProductImage } from '../../components/common/ProductCard.jsx';
import { fmtMoney } from '../../utils/format.js';

export default function Cart() {
  const { lines, setQty, remove, subtotal, shipping, total, freeFrom } = useCart();
  const left = Math.max(0, freeFrom - subtotal);

  if (!lines.length) return <PageTransition className="mx-auto max-w-2xl px-4 py-16"><img src="/images/empty-cart.jpg" alt="" className="mx-auto mb-6 aspect-[4/3] w-full max-w-sm rounded-[var(--radius-lg)] object-cover" /><EmptyState title="Your cart is empty" text="Add a few favourites and they will wait for you here." action={<Link to="/shop"><Button>Browse the shop</Button></Link>} /></PageTransition>;

  return (
    <PageTransition className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="eyebrow mb-2">Shopping bag</p><h1 className="text-5xl">Your cart</h1>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_22rem]">
        <div>
          <div className="mb-5 border-y border-sage-300 py-4">
            <p className="text-sm font-semibold">{left > 0 ? `Add ${fmtMoney(left)} more for free shipping` : 'You have free shipping'}</p>
            <div className="mt-2 h-1 overflow-hidden bg-sage-100"><motion.div className="h-full bg-tomato" animate={{ width: `${Math.min(100, (subtotal / freeFrom) * 100)}%` }} /></div>
          </div>
          <ul className="divide-y divide-sage-300 border-y border-sage-300">
            <AnimatePresence initial={false}>
              {lines.map((l) => (
                <motion.li key={l._id} layout exit={{ opacity: 0, height: 0 }} className="flex gap-4 overflow-hidden py-5">
                  <Link to={`/product/${l.slug}`} className="h-28 w-28 shrink-0"><ProductImage product={l} className="h-28 w-28 rounded-[var(--radius-md)]" /></Link>
                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex justify-between gap-3"><div><p className="text-xs font-semibold uppercase text-muted">{l.brand}</p><Link to={`/product/${l.slug}`} className="font-display text-lg hover:underline">{l.name}</Link></div><p className="font-display text-lg">{fmtMoney(l.price * l.qty)}</p></div>
                    <div className="flex items-center justify-between">
                      <div className="flex h-10 items-center rounded-[var(--radius-md)] border border-sage-300" role="group" aria-label={`Quantity for ${l.name}`}>
                        <button className="grid h-10 w-9 place-items-center disabled:opacity-40" disabled={l.qty <= 1} onClick={() => setQty(l._id, l.qty - 1)} aria-label="Decrease"><Minus size={14} /></button>
                        <span className="w-7 text-center text-sm font-bold">{l.qty}</span>
                        <button className="grid h-10 w-9 place-items-center disabled:opacity-40" disabled={l.qty >= l.stock} onClick={() => setQty(l._id, l.qty + 1)} aria-label="Increase"><Plus size={14} /></button>
                      </div>
                      <button onClick={() => remove(l._id)} className="flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.14em] text-tomato-700 hover:underline"><Trash2 size={15} />Remove</button>
                    </div>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul><Link to="/shop" className="mt-6 inline-block text-xs font-semibold uppercase tracking-[0.14em] underline decoration-tomato decoration-2 underline-offset-8 hover:text-tomato-700">&larr; Continue shopping</Link>
        </div>
        <aside className="h-fit space-y-4 bg-sage-100 p-6 lg:sticky lg:top-24">
          <h2 className="font-display text-2xl">Summary</h2>
          <dl className="space-y-2 text-sm"><div className="flex justify-between"><dt>Subtotal</dt><dd>{fmtMoney(subtotal)}</dd></div><div className="flex justify-between"><dt>Shipping</dt><dd>{shipping ? fmtMoney(shipping) : 'Free'}</dd></div><div className="flex justify-between border-t border-sage-300 pt-3 font-display text-xl"><dt>Total</dt><dd>{fmtMoney(total)}</dd></div></dl>
          <Link to="/checkout" className="block"><Button size="lg" className="w-full">Checkout</Button></Link>
          <p className="text-xs text-muted">Secure checkout and 30-day returns. Final prices and stock are confirmed when you place the order.</p>
        </aside>
      </div>
    </PageTransition>
  );
}
