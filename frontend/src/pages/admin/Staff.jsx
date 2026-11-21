import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus } from 'lucide-react';
import { peopleApi } from '../../services/index.js';
import { parseError } from '../../api/client.js';
import { useApi } from '../../hooks/useApi.js';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { staffSchema } from '../../validations/index.js';
import { PageTransition } from '../../components/common/Animated.jsx';
import { PageHeader } from '../../components/common/AdminBits.jsx';
import { DataTable } from '../../components/tables/DataTable.jsx';
import { AnimatedModal } from '../../components/modals/AnimatedModal.jsx';
import { Input, PasswordInput, Select } from '../../components/forms/Fields.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Badge } from '../../components/ui/Feedback.jsx';

function StaffForm({ onDone }) {
  const toast = useToast();
  const [err, setErr] = useState('');
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(staffSchema), defaultValues: { role: 'stylist' } });
  const submit = async (v) => { try { await peopleApi.createStaff(v); toast.success('Staff member added'); onDone(); } catch (e) { setErr(parseError(e).message); } };
  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
      <Input label="Full name" error={errors.name?.message} {...register('name')} />
      <Input label="Email" type="email" error={errors.email?.message} {...register('email')} />
      <PasswordInput label="Temporary password" meter value={watch('password')} error={errors.password?.message} {...register('password')} />
      <div className="grid grid-cols-2 gap-4"><Select label="Role" {...register('role')}>{['stylist', 'cashier', 'manager', 'admin'].map((r) => <option key={r}>{r}</option>)}</Select><Input label="Job title" {...register('title')} /></div>
      {err && <p role="alert" className="rounded-md bg-tomato-50 p-2 text-sm font-semibold text-tomato-700">{err}</p>}
      <Button type="submit" loading={isSubmitting}>Add staff member</Button>
    </form>
  );
}

export default function Staff() {
  const { user } = useAuth();
  const toast = useToast();
  const state = useApi(() => peopleApi.staff(), []);
  const [open, setOpen] = useState(false);
  const toggle = async (s) => { try { await peopleApi.updateStaff(s._id, { isActive: !s.isActive }); toast.success(s.isActive ? 'Access removed' : 'Access restored'); state.reload(); } catch (e) { toast.error(parseError(e).message); } };
  return (
    <PageTransition>
      <PageHeader title="Staff" sub="Team members and their access" actions={<Button icon={Plus} onClick={() => setOpen(true)}>Add staff</Button>} />
      <DataTable state={state} rows={state.data?.data.items} columns={[
        { header: 'Name', cell: (s) => <div><b>{s.name}</b><p className="text-xs text-muted">{s.email}</p></div> },
        { header: 'Role', cell: (s) => <Badge tone={s.role === 'admin' ? 'ink' : 'sage'}>{s.role}</Badge> }, { header: 'Title', cell: (s) => s.title || '—' },
        { header: 'Status', cell: (s) => <Badge tone={s.isActive ? 'sage' : 'tomato'}>{s.isActive ? 'Active' : 'Disabled'}</Badge> },
        { header: '', className: 'text-right', cell: (s) => s._id === user._id ? <span className="text-xs text-muted">You</span> : <Button size="sm" variant="outline" onClick={() => toggle(s)}>{s.isActive ? 'Disable' : 'Enable'}</Button> },
      ]} />
      <AnimatedModal open={open} onClose={() => setOpen(false)} title="Add staff member">{open && <StaffForm onDone={() => { setOpen(false); state.reload(); }} />}</AnimatedModal>
    </PageTransition>
  );
}
