import { useState } from 'react';
import { NavLink, Route, Routes } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Trash2 } from 'lucide-react';
import { authApi, bookingApi, orderApi, productApi } from '../../services/index.js';
import { parseError } from '../../api/client.js';
import { useApi } from '../../hooks/useApi.js';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { addressSchema, profileSchema } from '../../validations/index.js';
import { Input } from '../../components/forms/Fields.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Link } from 'react-router-dom';
import { PageTransition } from '../../components/common/Animated.jsx';
import { Badge, EmptyState, StateView, Skeleton, statusTone } from '../../components/ui/Feedback.jsx';
import { ProductCard } from '../../components/common/ProductCard.jsx';
import { fmtDate, fmtDateTime, fmtMoney, cx } from '../../utils/format.js';

function Orders() {
  const toast = useToast();
  const state = useApi(() => orderApi.mine({ limit: 50 }), []);
  const cancel = async (id) => {
    try { await orderApi.cancel(id); toast.success('Order cancelled'); state.reload(); } catch (e) { toast.error(parseError(e).message); }
  };
  return (
    <StateView state={state} skeleton={<Skeleton className="h-40" />} isEmpty={(d) => !d.data.items.length} empty={<EmptyState title="No orders yet" text="When you place an order it will show up here." action={<Link to="/shop"><Button>Start shopping</Button></Link>} />}>
      {(d) => (
        <ul className="space-y-3">{d.data.items.map((o) => (
          <li key={o._id} className="border border-sage-300 p-5 transition-colors hover:bg-sage-50">
            <div className="flex flex-wrap items-center justify-between gap-2"><div><Link to={`/order/${o._id}`} className="font-display text-lg hover:underline">{o.number}</Link><p className="text-sm text-muted">{fmtDate(o.createdAt)}</p></div><div className="flex items-center gap-3"><Badge tone={statusTone(o.status)}>{o.status}</Badge><b>{fmtMoney(o.total)}</b></div></div>
            <p className="mt-2 truncate text-sm text-muted">{o.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}</p>
            {['pending', 'paid', 'packed'].includes(o.status) && <Button variant="ghost" size="sm" className="mt-2 text-tomato-700" onClick={() => cancel(o._id)}>Cancel order</Button>}
          </li>
        ))}</ul>
      )}
    </StateView>
  );
}

function Wishlist() {
  const { user } = useAuth();
  const ids = user.wishlist || [];
  const state = useApi(() => (ids.length ? productApi.list({ limit: 100 }) : Promise.resolve({ data: { items: [] } })), [ids.length]);
  return (
    <StateView state={state} skeleton={<Skeleton className="h-40" />} isEmpty={() => !ids.length} empty={<EmptyState title="Your wishlist is empty" text="Tap the heart on any product to save it here." action={<Link to="/shop"><Button>Browse the shop</Button></Link>} />}>
      {(d) => <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-3">{d.data.items.filter((p) => ids.includes(p._id)).map((p) => <ProductCard key={p._id} product={p} />)}</div>}
    </StateView>
  );
}

function Bookings() {
  const toast = useToast();
  const state = useApi(() => bookingApi.list({ limit: 50, sort: '-start' }), []);
  const cancel = async (id) => { try { await bookingApi.setStatus(id, 'cancelled'); toast.success('Booking cancelled'); state.reload(); } catch (e) { toast.error(parseError(e).message); } };
  return (
    <StateView state={state} skeleton={<Skeleton className="h-40" />} isEmpty={(d) => !d.data.items.length} empty={<EmptyState title="No bookings" text="Book a service and it will appear here." action={<Link to="/book"><Button>Book now</Button></Link>} />}>
      {(d) => <ul className="space-y-3">{d.data.items.map((b) => (
        <li key={b._id} className="flex flex-wrap items-center justify-between gap-3 border border-sage-300 p-5 transition-colors hover:bg-sage-50">
          <div><p className="font-bold">{b.service?.name}</p><p className="text-sm text-muted">{fmtDateTime(b.start)} with {b.stylist?.name}</p></div>
          <div className="flex items-center gap-3"><Badge tone={statusTone(b.status)}>{b.status.replace('_', ' ')}</Badge>{b.status === 'booked' && new Date(b.start) > new Date() && <Button size="sm" variant="outline" onClick={() => cancel(b._id)}>Cancel</Button>}</div>
        </li>))}</ul>}
    </StateView>
  );
}

function Profile() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const p = useForm({ resolver: zodResolver(profileSchema), defaultValues: { name: user.name, phone: user.phone || '' } });
  const a = useForm({ resolver: zodResolver(addressSchema) });
  const saveProfile = async (v) => { try { const r = await authApi.updateProfile(v); setUser({ ...user, ...r.data.user }); toast.success('Profile saved'); } catch (e) { toast.error(parseError(e).message); } };
  const addAddress = async (v) => { try { const r = await authApi.addAddress(v); setUser({ ...user, addresses: r.data.user.addresses }); a.reset(); toast.success('Address added'); } catch (e) { toast.error(parseError(e).message); } };
  const removeAddress = async (id) => { try { const r = await authApi.removeAddress(id); setUser({ ...user, addresses: r.data.user.addresses }); toast.success('Address removed'); } catch (e) { toast.error(parseError(e).message); } };
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <form onSubmit={p.handleSubmit(saveProfile)} className="space-y-4 rounded-[var(--radius-lg)] border border-sage-300 bg-white/50 p-6" noValidate>
        <h2 className="text-xl font-bold">Profile</h2>
        <Input label="Name" error={p.formState.errors.name?.message} {...p.register('name')} /><Input label="Email" value={user.email} disabled readOnly /><Input label="Phone" error={p.formState.errors.phone?.message} {...p.register('phone')} />
        <p className="text-sm text-muted">{user.loyaltyPoints || 0} loyalty points</p>
        <Button type="submit" loading={p.formState.isSubmitting}>Save changes</Button>
      </form>
      <div className="space-y-4 rounded-[var(--radius-lg)] border border-sage-300 bg-white/50 p-6">
        <h2 className="text-xl font-bold">Addresses</h2>
        {(user.addresses || []).map((x) => <div key={x._id} className="flex items-center justify-between rounded-[var(--radius-md)] bg-sage-50 p-3 text-sm"><span>{x.line1}, {x.city} {x.isDefault && <Badge tone="sage">Default</Badge>}</span><button aria-label="Remove address" onClick={() => removeAddress(x._id)} className="text-tomato-700"><Trash2 size={16} /></button></div>)}
        <form onSubmit={a.handleSubmit(addAddress)} className="space-y-3" noValidate>
          <Input label="Street address" error={a.formState.errors.line1?.message} {...a.register('line1')} /><div className="grid grid-cols-2 gap-3"><Input label="City" error={a.formState.errors.city?.message} {...a.register('city')} /><Input label="Postcode" {...a.register('postcode')} /></div>
          <Button type="submit" variant="outline" loading={a.formState.isSubmitting}>Add address</Button>
        </form>
      </div>
    </div>
  );
}

const TABS = [['', 'Orders'], ['bookings', 'Bookings'], ['wishlist', 'Wishlist'], ['profile', 'Profile']];

export default function Account() {
  const { user } = useAuth();
  return (
    <PageTransition className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <p className="eyebrow mb-2">Your account</p><h1 className="text-5xl">Hello, {user.name.split(' ')[0]}</h1>
      <nav className="hide-scroll mt-6 flex gap-6 overflow-x-auto border-b border-sage-300" aria-label="Account">
        {TABS.map(([to, label]) => <NavLink key={label} to={`/account/${to}`.replace(/\/$/, '') || '/account'} end className={({ isActive }) => cx('shrink-0 border-b-2 px-1 py-2 text-xs font-semibold uppercase tracking-[0.14em]', isActive ? 'border-tomato text-ink' : 'border-transparent text-muted hover:text-ink')}>{label}</NavLink>)}
      </nav>
      <div className="mt-8">
        <Routes><Route index element={<Orders />} /><Route path="orders" element={<Orders />} /><Route path="bookings" element={<Bookings />} /><Route path="wishlist" element={<Wishlist />} /><Route path="profile" element={<Profile />} /></Routes>
      </div>
    </PageTransition>
  );
}
