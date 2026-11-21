import { useState } from 'react';
import { orderApi } from '../../services/index.js';
import { parseError } from '../../api/client.js';
import { useApi } from '../../hooks/useApi.js';
import { useToast } from '../../contexts/ToastContext.jsx';
import { PageTransition } from '../../components/common/Animated.jsx';
import { PageHeader } from '../../components/common/AdminBits.jsx';
import { DataTable, Pagination } from '../../components/tables/DataTable.jsx';
import { Badge } from '../../components/ui/Feedback.jsx';
import { fmtDateTime, fmtMoney } from '../../utils/format.js';

const STATUSES = ['pending', 'paid', 'packed', 'shipped', 'delivered', 'completed', 'cancelled'];

export default function Orders() {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [source, setSource] = useState('');
  const state = useApi(() => orderApi.list({ page, limit: 15, status: status || undefined, source: source || undefined }), [page, status, source]);
  const rows = state.data?.data.items;

  const change = async (o, next) => {
    try { await orderApi.setStatus(o._id, next); toast.success(`${o.number} marked ${next}`); state.reload(); } catch (e) { toast.error(parseError(e).message); state.reload(); }
  };
  const sel = 'h-10 rounded-[var(--radius-md)] border border-sage-300 bg-off px-3 text-sm';

  return (
    <PageTransition>
      <PageHeader title="Orders" sub="Online and in-store sales" actions={<>
        <select aria-label="Filter by source" className={sel} value={source} onChange={(e) => { setSource(e.target.value); setPage(1); }}><option value="">All sources</option><option value="web">Online</option><option value="pos">In store</option></select>
        <select aria-label="Filter by status" className={sel} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></>} />
      <DataTable state={state} rows={rows} empty="No orders match these filters" columns={[
        { header: 'Order', cell: (o) => <b>{o.number}</b> },
        { header: 'Date', cell: (o) => fmtDateTime(o.createdAt) },
        { header: 'Customer', cell: (o) => o.user?.name || 'Walk-in' },
        { header: 'Source', cell: (o) => <Badge>{o.source === 'pos' ? 'In store' : 'Online'}</Badge> },
        { header: 'Total', cell: (o) => fmtMoney(o.total), className: 'font-semibold' },
        { header: 'Status', cell: (o) => (
          o.status === 'cancelled' ? <Badge tone="tomato">cancelled</Badge> :
          <select aria-label={`Status of ${o.number}`} value={o.status} onChange={(e) => change(o, e.target.value)} className="h-9 rounded-md border border-sage-300 bg-off px-2 text-sm">{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>) },
      ]} />
      <Pagination meta={state.data?.meta} page={page} onPage={setPage} />
    </PageTransition>
  );
}
