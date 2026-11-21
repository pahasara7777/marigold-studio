import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { bookingApi, peopleApi, serviceApi } from '../../services/index.js';
import { parseError } from '../../api/client.js';
import { useApi } from '../../hooks/useApi.js';
import { useToast } from '../../contexts/ToastContext.jsx';
import { PageTransition } from '../../components/common/Animated.jsx';
import { PageHeader } from '../../components/common/AdminBits.jsx';
import { AnimatedModal } from '../../components/modals/AnimatedModal.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Badge, EmptyState, StateView, Skeleton } from '../../components/ui/Feedback.jsx';
import { fmtMoney, fmtTime, toLocalInput } from '../../utils/format.js';

const STATUSES = ['booked', 'checked_in', 'in_service', 'completed', 'cancelled', 'no_show'];
const startOfWeek = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };

function NewBooking({ onDone }) {
  const toast = useToast();
  const services = useApi(() => serviceApi.list(), []);
  const stylists = useApi(() => peopleApi.stylists(), []);
  const clients = useApi(() => peopleApi.clients({ limit: 100, sort: 'name' }), []);
  const [f, setF] = useState({ client: '', service: '', stylist: '', start: '' });
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const sel = 'mt-1 h-11 w-full rounded-[var(--radius-md)] border border-sage-300 bg-off px-3 text-sm';
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (!f.client || !f.service || !f.stylist || !f.start) return setErr('Please fill in every field');
    setBusy(true);
    try { await bookingApi.create({ ...f, start: new Date(f.start).toISOString() }); toast.success('Booking created'); onDone(); } catch (x) { setErr(parseError(x).message); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      <label className="block text-sm font-semibold">Client<select className={sel} value={f.client} onChange={set('client')}><option value="">Choose…</option>{(clients.data?.data.items || []).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select></label>
      <label className="block text-sm font-semibold">Service<select className={sel} value={f.service} onChange={set('service')}><option value="">Choose…</option>{(services.data?.data.items || []).filter((s) => s.isActive).map((s) => <option key={s._id} value={s._id}>{s.name} · {fmtMoney(s.price)}</option>)}</select></label>
      <label className="block text-sm font-semibold">Stylist<select className={sel} value={f.stylist} onChange={set('stylist')}><option value="">Choose…</option>{(stylists.data?.data.items || []).map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}</select></label>
      <label className="block text-sm font-semibold">Start<input type="datetime-local" min={toLocalInput(new Date())} step="900" className={sel} value={f.start} onChange={set('start')} /></label>
      {err && <p role="alert" className="rounded-md bg-tomato-50 p-2 text-sm font-semibold text-tomato-700">{err}</p>}
      <Button type="submit" loading={busy}>Create booking</Button>
    </form>
  );
}

export default function Calendar() {
  const toast = useToast();
  const [week, setWeek] = useState(() => startOfWeek(new Date()));
  const [open, setOpen] = useState(false);
  const end = useMemo(() => new Date(week.getTime() + 7 * 864e5 - 1), [week]);
  const state = useApi(() => bookingApi.list({ from: week.toISOString(), to: end.toISOString(), limit: 200 }), [week]);

  const days = Array.from({ length: 7 }, (_, i) => new Date(week.getTime() + i * 864e5));
  const items = state.data?.data.items || [];
  const shift = (n) => setWeek((w) => new Date(w.getTime() + n * 7 * 864e5));
  const setStatus = async (b, s) => { try { await bookingApi.setStatus(b._id, s); toast.success(`Marked ${s.replace('_', ' ')}`); state.reload(); } catch (e) { toast.error(parseError(e).message); state.reload(); } };

  return (
    <PageTransition>
      <PageHeader title="Calendar" sub={`${week.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${new Date(end).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`} actions={<>
        <Button variant="outline" size="sm" aria-label="Previous week" onClick={() => shift(-1)}><ChevronLeft size={16} /></Button>
        <Button variant="outline" size="sm" onClick={() => setWeek(startOfWeek(new Date()))}>This week</Button>
        <Button variant="outline" size="sm" aria-label="Next week" onClick={() => shift(1)}><ChevronRight size={16} /></Button>
        <Button icon={Plus} onClick={() => setOpen(true)}>New booking</Button></>} />
      <StateView state={state} skeleton={<Skeleton className="h-96" />}>
        {() => (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-7">
            {days.map((d) => {
              const list = items.filter((b) => new Date(b.start).toDateString() === d.toDateString());
              const today = d.toDateString() === new Date().toDateString();
              return (
                <section key={+d} className={`min-h-40 rounded-[var(--radius-lg)] border p-3 ${today ? 'border-ink bg-sage-100' : 'border-sage-300 bg-off'}`} aria-label={d.toDateString()}>
                  <h3 className="mb-2 text-sm font-bold">{d.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' })}{today && <Badge tone="tomato" className="ml-2">Today</Badge>}</h3>
                  {list.length === 0 ? <p className="text-xs text-muted">No bookings</p> : <ul className="space-y-2">{list.map((b) => (
                    <li key={b._id} className="rounded-[var(--radius-md)] border border-sage-300 bg-off p-2 text-xs">
                      <p className="font-bold">{fmtTime(b.start)} · {b.service?.name}</p><p className="text-muted">{b.client?.name} with {b.stylist?.name}</p>
                      <select aria-label="Booking status" value={b.status} onChange={(e) => setStatus(b, e.target.value)} className="mt-1 h-8 w-full rounded border border-sage-300 bg-off px-1 text-xs">{STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select>
                    </li>))}</ul>}
                </section>
              );
            })}
          </div>
        )}
      </StateView>
      {!state.loading && items.length === 0 && <div className="mt-6"><EmptyState title="No bookings this week" text="Create one with the New booking button." /></div>}
      <AnimatedModal open={open} onClose={() => setOpen(false)} title="New booking">{open && <NewBooking onDone={() => { setOpen(false); state.reload(); }} />}</AnimatedModal>
    </PageTransition>
  );
}
