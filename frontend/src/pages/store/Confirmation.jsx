import { Link, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { Check } from 'lucide-react';
import { orderApi } from '../../services/index.js';
import { useApi } from '../../hooks/useApi.js';
import { PageTransition } from '../../components/common/Animated.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Badge, StateView, Skeleton, statusTone } from '../../components/ui/Feedback.jsx';
import { fmtMoney } from '../../utils/format.js';

export default function Confirmation() {
  const { id } = useParams();
  const state = useApi(() => orderApi.get(id), [id]);
  return (
    <PageTransition className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
      <StateView state={state} skeleton={<Skeleton className="h-96" />}>
        {({ data: { order } }) => (
          <div className="space-y-6 text-center">
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 15 }} className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-sage-700 text-off"><Check size={30} strokeWidth={3} /></motion.span>
            <div><p className="eyebrow mb-2">Order confirmed</p><h1 className="text-5xl">Thank you for your order</h1><p className="mt-1 text-muted">Order <b className="text-ink">{order.number}</b> <Badge tone={statusTone(order.status)}>{order.status}</Badge></p></div>
            <div className="border-y border-sage-300 py-6 text-left">
              <ul className="space-y-2 text-sm">{order.items.map((l) => <li key={l.product} className="flex justify-between"><span>{l.qty} × {l.name}</span><span>{fmtMoney(l.price * l.qty)}</span></li>)}</ul>
              <dl className="mt-4 space-y-1 border-t border-sage-300 pt-3 text-sm"><div className="flex justify-between"><dt>Shipping</dt><dd>{order.shipping ? fmtMoney(order.shipping) : 'Free'}</dd></div><div className="flex justify-between font-display text-xl"><dt>Total</dt><dd>{fmtMoney(order.total)}</dd></div></dl>
              <p className="mt-4 text-sm text-muted">Delivering to {order.address?.line1}, {order.address?.city}.</p>
            </div>
            <ol className="grid gap-3 text-left text-sm sm:grid-cols-3">{[['1', 'We pack your order'], ['2', 'It ships with tracking'], ['3', 'Delivered to your door']].map(([n, t]) => <li key={n} className="flex items-center gap-3 bg-sage-100 p-4"><span className="font-display text-2xl text-tomato">{n}</span>{t}</li>)}</ol><div className="flex justify-center gap-3"><Link to="/account/orders"><Button variant="outline">View my orders</Button></Link><Link to="/shop"><Button>Keep shopping</Button></Link></div>
          </div>
        )}
      </StateView>
    </PageTransition>
  );
}
