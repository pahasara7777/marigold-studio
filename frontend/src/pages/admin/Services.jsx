import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus } from 'lucide-react';
import { serviceApi } from '../../services/index.js';
import { parseError } from '../../api/client.js';
import { useApi } from '../../hooks/useApi.js';
import { useToast } from '../../contexts/ToastContext.jsx';
import { PageTransition } from '../../components/common/Animated.jsx';
import { PageHeader } from '../../components/common/AdminBits.jsx';
import { DataTable } from '../../components/tables/DataTable.jsx';
import { AnimatedModal } from '../../components/modals/AnimatedModal.jsx';
import { Input, Select } from '../../components/forms/Fields.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Badge } from '../../components/ui/Feedback.jsx';
import { fmtMoney } from '../../utils/format.js';

const schema = z.object({ name: z.string().trim().min(2, 'Name is required'), category: z.string(), durationMin: z.coerce.number().int().min(5, 'At least 5 minutes'), price: z.coerce.number().min(0) });
const CATS = ['Hair', 'Colour', 'Skin', 'Nails', 'Spa'];

function ServiceForm({ service, onDone }) {
  const toast = useToast();
  const [err, setErr] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: service || { category: 'Hair', durationMin: 60 } });
  const submit = async (v) => {
    try { service ? await serviceApi.update(service._id, v) : await serviceApi.create(v); toast.success('Service saved'); onDone(); } catch (e) { setErr(parseError(e).message); }
  };
  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
      <Input label="Name" error={errors.name?.message} {...register('name')} />
      <Select label="Category" {...register('category')}>{CATS.map((c) => <option key={c}>{c}</option>)}</Select>
      <div className="grid grid-cols-2 gap-4"><Input label="Minutes" type="number" error={errors.durationMin?.message} {...register('durationMin')} /><Input label="Price ($)" type="number" step="0.01" error={errors.price?.message} {...register('price')} /></div>
      {err && <p role="alert" className="rounded-md bg-tomato-50 p-2 text-sm font-semibold text-tomato-700">{err}</p>}
      <Button type="submit" loading={isSubmitting}>Save service</Button>
    </form>
  );
}

export default function Services() {
  const toast = useToast();
  const state = useApi(() => serviceApi.list(), []);
  const [modal, setModal] = useState(null);
  const toggle = async (s) => { try { await serviceApi.update(s._id, { isActive: !s.isActive }); toast.success(s.isActive ? 'Service hidden' : 'Service visible'); state.reload(); } catch (e) { toast.error(parseError(e).message); } };
  return (
    <PageTransition>
      <PageHeader title="Services" sub="What clients can book" actions={<Button icon={Plus} onClick={() => setModal({})}>New service</Button>} />
      <DataTable state={state} rows={state.data?.data.items} columns={[
        { header: 'Service', cell: (s) => <b>{s.name}</b> }, { header: 'Category', cell: (s) => s.category },
        { header: 'Duration', cell: (s) => `${s.durationMin} min` }, { header: 'Price', cell: (s) => fmtMoney(s.price) },
        { header: 'Status', cell: (s) => <Badge tone={s.isActive ? 'sage' : 'off'}>{s.isActive ? 'Bookable' : 'Hidden'}</Badge> },
        { header: '', className: 'text-right', cell: (s) => <div className="flex justify-end gap-1"><Button size="sm" variant="outline" onClick={() => setModal(s)}>Edit</Button><Button size="sm" variant="ghost" onClick={() => toggle(s)}>{s.isActive ? 'Hide' : 'Show'}</Button></div> },
      ]} />
      <AnimatedModal open={!!modal} onClose={() => setModal(null)} title={modal?._id ? 'Edit service' : 'New service'}>{modal && <ServiceForm key={modal._id || 'new'} service={modal._id ? modal : null} onDone={() => { setModal(null); state.reload(); }} />}</AnimatedModal>
    </PageTransition>
  );
}
