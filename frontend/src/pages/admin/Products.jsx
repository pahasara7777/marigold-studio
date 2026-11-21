import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus } from 'lucide-react';
import { productApi } from '../../services/index.js';
import { parseError } from '../../api/client.js';
import { useApi, useDebounced } from '../../hooks/useApi.js';
import { useToast } from '../../contexts/ToastContext.jsx';
import { productSchema } from '../../validations/index.js';
import { PageTransition } from '../../components/common/Animated.jsx';
import { PageHeader } from '../../components/common/AdminBits.jsx';
import { DataTable, Pagination } from '../../components/tables/DataTable.jsx';
import { AnimatedModal } from '../../components/modals/AnimatedModal.jsx';
import { Input, Select } from '../../components/forms/Fields.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Badge } from '../../components/ui/Feedback.jsx';
import { fmtMoney } from '../../utils/format.js';

const CATS = ['Hair', 'Skin', 'Nails', 'Body', 'Tools', 'Gifts'];

function ProductForm({ product, onDone }) {
  const toast = useToast();
  const [err, setErr] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(productSchema),
    defaultValues: product ? { name: product.name, category: product.category, brand: product.brand || '', price: product.price, compareAtPrice: product.compareAtPrice || '', cost: product.cost || '', lowStockThreshold: product.lowStockThreshold, image: product.image || '', description: product.description || '', isFeatured: !!product.isFeatured } : { category: 'Hair', stock: 0, lowStockThreshold: 5 },
  });
  const submit = async (v) => {
    setErr('');
    try {
      const body = { ...v, brand: v.brand || undefined, image: v.image || undefined, description: v.description || undefined, compareAtPrice: v.compareAtPrice || undefined, cost: v.cost || undefined };
      if (product) { delete body.stock; await productApi.update(product._id, body); } else await productApi.create(body);
      toast.success(product ? 'Product updated' : 'Product created'); onDone();
    } catch (e) { setErr(parseError(e).message); }
  };
  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
      <Input label="Name" error={errors.name?.message} {...register('name')} />
      <div className="grid grid-cols-2 gap-4"><Select label="Category" {...register('category')}>{CATS.map((c) => <option key={c}>{c}</option>)}</Select><Input label="Brand" {...register('brand')} /></div>
      <div className="grid grid-cols-3 gap-4"><Input label="Price ($)" type="number" step="0.01" error={errors.price?.message} {...register('price')} />{!product && <Input label="Opening stock" type="number" error={errors.stock?.message} {...register('stock')} />}<Input label="Low-stock alert" type="number" {...register('lowStockThreshold')} /></div>
      <div className="grid grid-cols-2 gap-4"><Input label="Cost ($)" type="number" step="0.01" {...register('cost')} /><Input label="Was price ($, for sales)" type="number" step="0.01" {...register('compareAtPrice')} /></div>
      <Input label="Image path or URL" hint="e.g. /images/p1.png or https://…" error={errors.image?.message} {...register('image')} />
      <label className="block text-sm font-semibold">Description<textarea rows={3} maxLength={2000} className="mt-1.5 w-full rounded-[var(--radius-md)] border border-sage-300 bg-white/60 p-3 text-sm outline-none focus:border-ink" {...register('description')} /></label>
      <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" className="h-4 w-4 accent-[var(--color-tomato)]" {...register('isFeatured')} />Show in best sellers on the home page</label>
      {product && <p className="text-xs text-muted">Change stock levels from the Inventory page so every change is recorded.</p>}
      {err && <p role="alert" className="rounded-md bg-tomato-50 p-2 text-sm font-semibold text-tomato-700">{err}</p>}
      <Button type="submit" loading={isSubmitting}>{product ? 'Save changes' : 'Create product'}</Button>
    </form>
  );
}

export default function Products() {
  const toast = useToast();
  const [q, setQ] = useState(''); const dq = useDebounced(q);
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null); // null | {} | product
  const state = useApi(() => productApi.list({ all: 'true', page, limit: 15, q: dq || undefined, sort: 'name' }), [page, dq]);
  const archive = async (p) => { if (!window.confirm(`Archive "${p.name}"? It will be hidden from the shop.`)) return; try { await productApi.archive(p._id); toast.success('Product archived'); state.reload(); } catch (e) { toast.error(parseError(e).message); } };
  return (
    <PageTransition>
      <PageHeader title="Products" sub="What you sell online and in store" actions={<><input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search" aria-label="Search products" className="h-10 rounded-[var(--radius-md)] border border-sage-300 bg-off px-3 text-sm" /><Button icon={Plus} onClick={() => setModal({})}>New product</Button></>} />
      <DataTable state={state} rows={state.data?.data.items} columns={[
        { header: 'Product', cell: (p) => <div><b>{p.name}</b><p className="text-xs text-muted">{p.brand} · {p.category}</p></div> },
        { header: 'Price', cell: (p) => fmtMoney(p.price) },
        { header: 'Cost', cell: (p) => fmtMoney(p.cost) },
        { header: 'Stock', cell: (p) => <Badge tone={p.stock <= p.lowStockThreshold ? 'tomato' : 'sage'}>{p.stock}</Badge> },
        { header: 'Status', cell: (p) => <Badge tone={p.isActive ? 'sage' : 'off'}>{p.isActive ? 'Active' : 'Archived'}</Badge> },
        { header: '', className: 'text-right', cell: (p) => <div className="flex justify-end gap-1"><Button size="sm" variant="outline" onClick={() => setModal(p)}>Edit</Button>{p.isActive && <Button size="sm" variant="ghost" className="text-tomato-700" onClick={() => archive(p)}>Archive</Button>}</div> },
      ]} />
      <Pagination meta={state.data?.meta} page={page} onPage={setPage} />
      <AnimatedModal open={!!modal} onClose={() => setModal(null)} title={modal?._id ? 'Edit product' : 'New product'}>{modal && <ProductForm key={modal._id || 'new'} product={modal._id ? modal : null} onDone={() => { setModal(null); state.reload(); }} />}</AnimatedModal>
    </PageTransition>
  );
}
