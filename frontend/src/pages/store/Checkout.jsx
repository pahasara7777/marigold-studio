import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Banknote, CreditCard, Wallet } from 'lucide-react';
import { orderApi } from '../../services/index.js';
import { parseError } from '../../api/client.js';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useCart } from '../../contexts/CartContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { checkoutSchema } from '../../validations/index.js';
import { Input } from '../../components/forms/Fields.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { PageTransition } from '../../components/common/Animated.jsx';
import { ProductImage } from '../../components/common/ProductCard.jsx';
import { fmtMoney, cx } from '../../utils/format.js';

const PAY = [['card', 'Card', CreditCard, 'Pay securely now'], ['wallet', 'Wallet', Wallet, 'Use your wallet balance'], ['cod', 'Cash on delivery', Banknote, 'Pay when it arrives']];

export default function Checkout() {
  const { user } = useAuth();
  const cart = useCart();
  const toast = useToast();
  const nav = useNavigate();
  const [formError, setFormError] = useState('');
  const def = user.addresses?.find((a) => a.isDefault) || user.addresses?.[0];
  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { line1: def?.line1 || '', city: def?.city || '', postcode: def?.postcode || '', payment: 'card' },
  });
  const payment = watch('payment');

  if (!cart.lines.length) return <Navigate to="/cart" replace />;

  const submit = async (values) => {
    setFormError('');
    try {
      const { payment: pay, ...address } = values;
      const res = await orderApi.checkout({ items: cart.lines.map((l) => ({ product: l._id, qty: l.qty })), payment: pay, address });
      cart.clear();
      nav(`/order/${res.data.order._id}`, { replace: true });
    } catch (err) {
      const e = parseError(err);
      setFormError(e.message);
      toast.error(e.message);
    }
  };

  return (
    <PageTransition className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <p className="eyebrow mb-2">Secure checkout</p><h1 className="text-5xl">Checkout</h1>
      <form onSubmit={handleSubmit(submit)} noValidate className="mt-8 grid gap-8 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-8">
          <section className="space-y-4"><h2 className="font-display text-2xl">Delivery address</h2>
            <Input label="Street address" autoComplete="street-address" error={errors.line1?.message} {...register('line1')} />
            <div className="grid gap-4 sm:grid-cols-2"><Input label="City" autoComplete="address-level2" error={errors.city?.message} {...register('city')} /><Input label="Postcode" autoComplete="postal-code" error={errors.postcode?.message} {...register('postcode')} /></div>
          </section>
          <section><h2 className="mb-3 font-display text-2xl">Payment</h2>
            <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Payment method">
              {PAY.map(([v, label, Icon, hint]) => (
                <label key={v} className={cx('cursor-pointer rounded-[var(--radius-md)] border p-4 transition-colors', payment === v ? 'border-ink bg-sage-100 ring-1 ring-ink' : 'border-sage-300 hover:bg-sage-50')}>
                  <input type="radio" value={v} className="sr-only" {...register('payment')} onChange={() => setValue('payment', v)} />
                  <Icon size={20} /><p className="mt-2 text-sm font-bold">{label}</p><p className="text-xs text-muted">{hint}</p>
                </label>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted">Card and wallet payments are recorded as paid in this build; connect a payment provider before taking real money.</p>
          </section>
          {formError && <p role="alert" className="rounded-[var(--radius-md)] bg-tomato-50 p-3 text-sm font-semibold text-tomato-700">{formError}</p>}
        </div>
        <aside className="h-fit space-y-4 bg-sage-100 p-6 lg:sticky lg:top-24">
          <h2 className="font-display text-2xl">Order</h2>
          <ul className="space-y-1 text-sm">{cart.lines.map((l) => <li key={l._id} className="flex items-center gap-3"><ProductImage product={l} className="h-12 w-12 shrink-0 rounded-[var(--radius-md)]" /><span className="flex-1 truncate">{l.qty} × {l.name}</span><span>{fmtMoney(l.price * l.qty)}</span></li>)}</ul>
          <dl className="space-y-1 border-t border-sage-300 pt-3 text-sm"><div className="flex justify-between"><dt>Shipping</dt><dd>{cart.shipping ? fmtMoney(cart.shipping) : 'Free'}</dd></div><div className="flex justify-between font-display text-xl"><dt>Total</dt><dd>{fmtMoney(cart.total)}</dd></div></dl>
          <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>Place order · {fmtMoney(cart.total)}</Button>
        </aside>
      </form>
    </PageTransition>
  );
}
