import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Clock } from 'lucide-react';
import { bookingApi, peopleApi, serviceApi } from '../../services/index.js';
import { parseError } from '../../api/client.js';
import { useApi } from '../../hooks/useApi.js';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { bookingSchema } from '../../validations/index.js';
import { Input, Select } from '../../components/forms/Fields.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { PageTransition } from '../../components/common/Animated.jsx';
import { ErrorState, Skeleton } from '../../components/ui/Feedback.jsx';
import { fmtMoney, toLocalInput } from '../../utils/format.js';

export default function Book() {
  const { user } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const services = useApi(() => serviceApi.list(), []);
  const stylists = useApi(() => peopleApi.stylists(), []);
  const [formError, setFormError] = useState('');
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(bookingSchema), defaultValues: { service: '', stylist: '', start: '' } });
  const svc = services.data?.data.items.find((s) => s._id === watch('service'));
  const min = toLocalInput(new Date(Date.now() + 36e5));

  if (services.error || stylists.error) return <div className="mx-auto max-w-xl px-4 py-16"><ErrorState error={services.error || stylists.error} onRetry={() => { services.reload(); stylists.reload(); }} /></div>;

  const submit = async (v) => {
    setFormError('');
    try {
      await bookingApi.create({ service: v.service, stylist: v.stylist, start: new Date(v.start).toISOString() });
      toast.success('Booking confirmed');
      nav('/account/bookings');
    } catch (err) { const e = parseError(err); setFormError(e.code === 'SLOT_TAKEN' ? 'That stylist is already booked at that time. Please pick another slot.' : e.message); }
  };

  return (
    <PageTransition className="mx-auto grid max-w-5xl gap-10 px-4 py-10 sm:px-6 md:grid-cols-[1fr_20rem]">
      <div>
        <div className="relative mb-2 overflow-hidden rounded-[var(--radius-lg)] bg-ink text-off">
          <img src="/images/n18.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-60" />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-ink/85 to-transparent" />
          <div className="relative px-6 py-10"><h1 className="text-4xl font-extrabold">Book a service</h1><p className="mt-1 text-sage-300">Pick a service, your stylist and a time.</p></div>
        </div>
        {!user ? (
          <div className="mt-8 rounded-[var(--radius-lg)] border border-sage-300 bg-white/50 p-6"><p className="font-semibold">Sign in to book</p><p className="mb-4 text-sm text-muted">We need an account so you can manage or cancel your booking.</p><Link to="/login" state={{ from: '/book' }}><Button>Sign in</Button></Link></div>
        ) : services.loading || stylists.loading ? <div className="mt-8 space-y-4"><Skeleton className="h-12" /><Skeleton className="h-12" /><Skeleton className="h-12" /></div> : (
          <form onSubmit={handleSubmit(submit)} noValidate className="mt-8 space-y-5">
            <Select label="Service" error={errors.service?.message} {...register('service')}><option value="">Choose a service</option>{services.data.data.items.map((s) => <option key={s._id} value={s._id}>{s.name} · {fmtMoney(s.price)}</option>)}</Select>
            <Select label="Stylist" error={errors.stylist?.message} {...register('stylist')}><option value="">Choose a stylist</option>{stylists.data.data.items.map((s) => <option key={s._id} value={s._id}>{s.name}{s.title ? `, ${s.title}` : ''}</option>)}</Select>
            <Input label="Date and time" type="datetime-local" min={min} step="900" error={errors.start?.message} {...register('start')} />
            {formError && <p role="alert" className="rounded-[var(--radius-md)] bg-tomato-50 p-3 text-sm font-semibold text-tomato-700">{formError}</p>}
            <Button type="submit" size="lg" loading={isSubmitting}>Confirm booking</Button>
          </form>
        )}
      </div>
      <aside className="h-fit rounded-[var(--radius-lg)] border border-sage-300 bg-sage-100 p-6">
        <h2 className="font-bold">Your booking</h2>
        {svc ? <div className="mt-3 space-y-1 text-sm"><p className="text-lg font-bold">{svc.name}</p><p className="flex items-center gap-1 text-muted"><Clock size={14} />{svc.durationMin} minutes</p><p className="pt-2 text-2xl font-extrabold">{fmtMoney(svc.price)}</p></div> : <p className="mt-2 text-sm text-muted">Choose a service to see the price and duration.</p>}
      </aside>
    </PageTransition>
  );
}
