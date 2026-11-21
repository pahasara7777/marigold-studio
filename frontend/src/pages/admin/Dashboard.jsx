import { motion } from 'motion/react';
import { CalendarCheck, DollarSign, ShoppingBag, UserPlus } from 'lucide-react';
import { dashboardApi } from '../../services/index.js';
import { useApi } from '../../hooks/useApi.js';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { PageTransition } from '../../components/common/Animated.jsx';
import { PageHeader, Panel, StatCard } from '../../components/common/AdminBits.jsx';
import { Badge, StateView, Skeleton } from '../../components/ui/Feedback.jsx';
import { container } from '../../animations/variants.js';
import { fmtDateTime, fmtMoney } from '../../utils/format.js';

function Bars({ series }) {
  const max = Math.max(1, ...series.map((s) => s.web + s.pos));
  return (
    <div className="flex h-48 items-end gap-3" role="img" aria-label="Sales for the last 7 days, online and in store">
      {series.map((s, i) => {
        const day = new Date(s.date + 'T00:00').toLocaleDateString('en-US', { weekday: 'short' });
        return (
          <div key={s.date} className="flex flex-1 flex-col items-center gap-2" title={`${day}: online ${fmtMoney(s.web)}, in store ${fmtMoney(s.pos)}`}>
            <div className="flex h-40 w-full flex-col justify-end gap-0.5">
              <motion.div initial={{ height: 0 }} animate={{ height: `${(s.web / max) * 100}%` }} transition={{ delay: i * 0.05, duration: 0.6 }} className="w-full rounded-t-md bg-tomato" />
              <motion.div initial={{ height: 0 }} animate={{ height: `${(s.pos / max) * 100}%` }} transition={{ delay: i * 0.05 + 0.1, duration: 0.6 }} className="w-full rounded-b-sm bg-sage" />
            </div>
            <span className="text-xs text-muted">{day}</span>
          </div>
        );
      })}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const state = useApi(() => dashboardApi.get(), []);
  return (
    <PageTransition>
      <PageHeader title={`Good day, ${user.name.split(' ')[0]}`} sub="Here is how the salon is doing." />
      <StateView state={state} skeleton={<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-28" />)}</div>}>
        {({ data: d }) => (
          <div className="space-y-6">
            <motion.div variants={container()} initial="hidden" animate="show" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard label="Revenue today" value={d.todayRevenue} format={fmtMoney} icon={DollarSign} tone="tomato" />
              <StatCard label="Orders today" value={d.todayOrders} icon={ShoppingBag} />
              <StatCard label="Bookings today" value={d.bookingsToday} icon={CalendarCheck} />
              <StatCard label="New clients (7d)" value={d.newClients} icon={UserPlus} />
            </motion.div>
            <div className="grid gap-6 xl:grid-cols-3">
              <Panel title="Sales, last 7 days" className="xl:col-span-2" action={<div className="flex gap-3 text-xs"><span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-sm bg-tomato" />Online</span><span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-sm bg-sage" />In store</span></div>}><Bars series={d.series} /></Panel>
              <Panel title="Low stock">
                {d.lowStock.length === 0 ? <p className="text-sm text-muted">All products are well stocked.</p> : <ul className="space-y-2 text-sm">{d.lowStock.map((p) => <li key={p._id} className="flex justify-between"><span className="truncate pr-2">{p.name}</span><Badge tone={p.stock === 0 ? 'tomato' : 'off'}>{p.stock} left</Badge></li>)}</ul>}
              </Panel>
              <Panel title="Top products">{d.topProducts.length === 0 ? <p className="text-sm text-muted">No sales yet this week.</p> : <ul className="space-y-2 text-sm">{d.topProducts.map((p) => <li key={p._id} className="flex justify-between"><span className="truncate pr-2">{p._id}</span><b>{fmtMoney(p.revenue)}</b></li>)}</ul>}</Panel>
              <Panel title="Upcoming bookings" className="xl:col-span-2">{d.upcoming.length === 0 ? <p className="text-sm text-muted">No upcoming bookings.</p> : <ul className="divide-y divide-sage-100 text-sm">{d.upcoming.map((b) => <li key={b._id} className="flex flex-wrap justify-between gap-2 py-2"><span><b>{b.client?.name}</b> · {b.service?.name}</span><span className="text-muted">{fmtDateTime(b.start)} · {b.stylist?.name}</span></li>)}</ul>}</Panel>
            </div>
          </div>
        )}
      </StateView>
    </PageTransition>
  );
}
