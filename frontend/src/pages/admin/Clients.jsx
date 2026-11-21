import { useState } from 'react';
import { peopleApi } from '../../services/index.js';
import { useApi, useDebounced } from '../../hooks/useApi.js';
import { PageTransition } from '../../components/common/Animated.jsx';
import { PageHeader } from '../../components/common/AdminBits.jsx';
import { DataTable, Pagination } from '../../components/tables/DataTable.jsx';
import { fmtDate, initials } from '../../utils/format.js';

export default function Clients() {
  const [q, setQ] = useState(''); const dq = useDebounced(q);
  const [page, setPage] = useState(1);
  const state = useApi(() => peopleApi.clients({ page, limit: 15, q: dq || undefined, sort: 'name' }), [page, dq]);
  return (
    <PageTransition>
      <PageHeader title="Clients" sub="Everyone who has an account" actions={<input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search name or email" aria-label="Search clients" className="h-10 w-64 rounded-[var(--radius-md)] border border-sage-300 bg-off px-3 text-sm" />} />
      <DataTable state={state} rows={state.data?.data.items} empty="No clients found" columns={[
        { header: 'Client', cell: (c) => <div className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-full bg-sage text-xs font-bold">{initials(c.name)}</span><div><b>{c.name}</b><p className="text-xs text-muted">{c.email}</p></div></div> },
        { header: 'Phone', cell: (c) => c.phone || '—' }, { header: 'Points', cell: (c) => c.loyaltyPoints || 0 }, { header: 'Joined', cell: (c) => fmtDate(c.createdAt) },
      ]} />
      <Pagination meta={state.data?.meta} page={page} onPage={setPage} />
    </PageTransition>
  );
}
