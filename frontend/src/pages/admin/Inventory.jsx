import { useState } from 'react';
import { inventoryApi, productApi } from '../../services/index.js';
import { parseError } from '../../api/client.js';
import { useApi } from '../../hooks/useApi.js';
import { useToast } from '../../contexts/ToastContext.jsx';
import { PageTransition } from '../../components/common/Animated.jsx';
import { PageHeader, Panel } from '../../components/common/AdminBits.jsx';
import { DataTable, Pagination } from '../../components/tables/DataTable.jsx';
import { AnimatedModal } from '../../components/modals/AnimatedModal.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Badge } from '../../components/ui/Feedback.jsx';
import { fmtDateTime } from '../../utils/format.js';

export default function Inventory() {
  const toast = useToast();
  const [lowOnly, setLow] = useState(false);
  const [page, setPage] = useState(1);
  const [mp, setMp] = useState(1);
  const [adj, setAdj] = useState(null);
  const [delta, setDelta] = useState(''); const [reason, setReason] = useState('restock'); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const products = useApi(() => productApi.list({ all: 'true', page, limit: 12, sort: 'stock', ...(lowOnly && { lowStock: 'true' }) }), [page, lowOnly]);
  const moves = useApi(() => inventoryApi.movements({ page: mp, limit: 8 }), [mp]);

  const save = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    const n = parseInt(delta, 10);
    if (!n) { setErr('Enter a non-zero whole number'); setBusy(false); return; }
    try { await inventoryApi.adjust({ product: adj._id, delta: reason === 'restock' || reason === 'return' ? Math.abs(n) : -Math.abs(n), reason }); toast.success('Stock updated'); setAdj(null); setDelta(''); products.reload(); moves.reload(); }
    catch (x) { setErr(parseError(x).message); } finally { setBusy(false); }
  };

  return (
    <PageTransition className="space-y-8">
      <div>
        <PageHeader title="Inventory" sub="Stock levels and every change to them" actions={<label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={lowOnly} onChange={(e) => { setLow(e.target.checked); setPage(1); }} className="h-4 w-4 accent-[var(--color-tomato)]" />Low stock only</label>} />
        <DataTable state={products} rows={products.data?.data.items} empty={lowOnly ? 'Nothing is low on stock' : 'No products'} columns={[
          { header: 'Product', cell: (p) => <b>{p.name}</b> }, { header: 'SKU', cell: (p) => p.sku || '—' },
          { header: 'In stock', cell: (p) => <Badge tone={p.stock === 0 ? 'tomato' : p.stock <= p.lowStockThreshold ? 'tomato' : 'sage'}>{p.stock}</Badge> },
          { header: 'Alert at', cell: (p) => p.lowStockThreshold },
          { header: '', className: 'text-right', cell: (p) => <Button size="sm" variant="outline" onClick={() => { setAdj(p); setErr(''); }}>Adjust</Button> },
        ]} />
        <Pagination meta={products.data?.meta} page={page} onPage={setPage} />
      </div>
      <Panel title="Recent stock movements">
        <DataTable state={moves} rows={moves.data?.data.items} empty="No movements yet" columns={[
          { header: 'When', cell: (m) => fmtDateTime(m.createdAt) }, { header: 'Product', cell: (m) => m.product?.name || '—' },
          { header: 'Change', cell: (m) => <b className={m.delta < 0 ? 'text-tomato-700' : 'text-sage-700'}>{m.delta > 0 ? '+' : ''}{m.delta}</b> },
          { header: 'Reason', cell: (m) => <Badge>{m.reason}</Badge> }, { header: 'By', cell: (m) => m.by?.name || '—' },
        ]} />
        <Pagination meta={moves.data?.meta} page={mp} onPage={setMp} />
      </Panel>
      <AnimatedModal open={!!adj} onClose={() => setAdj(null)} title={`Adjust stock: ${adj?.name || ''}`} width="max-w-sm">
        <form onSubmit={save} className="space-y-4">
          <p className="text-sm text-muted">Currently {adj?.stock} in stock.</p>
          <label className="block text-sm font-semibold">Reason<select value={reason} onChange={(e) => setReason(e.target.value)} className="mt-1 h-11 w-full rounded-[var(--radius-md)] border border-sage-300 bg-off px-3"><option value="restock">Restock (add)</option><option value="return">Customer return (add)</option><option value="damage">Damaged (remove)</option><option value="adjustment">Count correction (remove)</option></select></label>
          <label className="block text-sm font-semibold">Quantity<input type="number" min="1" value={delta} onChange={(e) => setDelta(e.target.value)} className="mt-1 h-11 w-full rounded-[var(--radius-md)] border border-sage-300 bg-off px-3" /></label>
          {err && <p role="alert" className="rounded-md bg-tomato-50 p-2 text-sm font-semibold text-tomato-700">{err}</p>}
          <Button type="submit" loading={busy}>Save adjustment</Button>
        </form>
      </AnimatedModal>
    </PageTransition>
  );
}
