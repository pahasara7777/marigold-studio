import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'motion/react';
import { Banknote, Plus, Receipt, TrendingUp, Wallet } from 'lucide-react';
import { financeApi } from '../../services/index.js';
import { parseError } from '../../api/client.js';
import { useApi } from '../../hooks/useApi.js';
import { useToast } from '../../contexts/ToastContext.jsx';
import { expenseSchema } from '../../validations/index.js';
import { PageTransition } from '../../components/common/Animated.jsx';
import { PageHeader, Panel, StatCard } from '../../components/common/AdminBits.jsx';
import { DataTable, Pagination } from '../../components/tables/DataTable.jsx';
import { AnimatedModal } from '../../components/modals/AnimatedModal.jsx';
import { Input, Select } from '../../components/forms/Fields.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Badge, StateView, Skeleton } from '../../components/ui/Feedback.jsx';
import { container } from '../../animations/variants.js';
import { fmtDate, fmtMoney } from '../../utils/format.js';

const CATS = ['Rent', 'Salaries', 'Supplies', 'Utilities', 'Marketing', 'Other'];
const iso = (d) => d.toISOString().slice(0, 10);

function ExpenseForm({ onDone }) {
  const toast = useToast();
  const [err, setErr] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(expenseSchema), defaultValues: { category: 'Supplies' } });
  const submit = async (v) => { try { await financeApi.addExpense(v); toast.success('Expense recorded'); onDone(); } catch (e) { setErr(parseError(e).message); } };
  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
      <Input label="What was it for?" error={errors.title?.message} {...register('title')} />
      <div className="grid grid-cols-2 gap-4"><Select label="Category" {...register('category')}>{CATS.map((c) => <option key={c}>{c}</option>)}</Select><Input label="Amount ($)" type="number" step="0.01" error={errors.amount?.message} {...register('amount')} /></div>
      {err && <p role="alert" className="rounded-md bg-tomato-50 p-2 text-sm font-semibold text-tomato-700">{err}</p>}
      <Button type="submit" loading={isSubmitting}>Record expense</Button>
    </form>
  );
}

export default function Finance() {
  const toast = useToast();
  const now = new Date();
  const [from, setFrom] = useState(iso(new Date(now.getFullYear(), now.getMonth(), 1)));
  const [to, setTo] = useState(iso(now));
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const summary = useApi(() => financeApi.summary({ from: new Date(from).toISOString(), to: new Date(to + 'T23:59:59').toISOString() }), [from, to]);
  const expenses = useApi(() => financeApi.expenses({ page, limit: 10 }), [page]);
  const reloadAll = () => { summary.reload(); expenses.reload(); };
  const remove = async (e) => { if (!window.confirm(`Delete expense "${e.title}"?`)) return; try { await financeApi.deleteExpense(e._id); toast.success('Expense deleted'); reloadAll(); } catch (x) { toast.error(parseError(x).message); } };
  const dateCls = 'h-10 rounded-[var(--radius-md)] border border-sage-300 bg-off px-3 text-sm';

  return (
    <PageTransition className="space-y-8">
      <div>
        <PageHeader title="Finance" sub="Revenue, costs and profit for the period" actions={<><input type="date" aria-label="From" className={dateCls} value={from} max={to} onChange={(e) => setFrom(e.target.value)} /><input type="date" aria-label="To" className={dateCls} value={to} min={from} onChange={(e) => setTo(e.target.value)} /></>} />
        <StateView state={summary} skeleton={<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-28" />)}</div>}>
          {({ data: d }) => (
            <div className="space-y-6">
              <motion.div variants={container()} initial="hidden" animate="show" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard label="Revenue" value={d.revenue} format={fmtMoney} icon={Banknote} />
                <StatCard label="Cost of goods" value={d.costOfGoods} format={fmtMoney} icon={Receipt} />
                <StatCard label="Expenses" value={d.expenses} format={fmtMoney} icon={Wallet} />
                <StatCard label="Profit" value={d.profit} format={fmtMoney} icon={TrendingUp} tone="tomato" />
              </motion.div>
              <Panel title="Expenses by category">{d.expensesByCategory.length === 0 ? <p className="text-sm text-muted">No expenses in this period.</p> : <ul className="space-y-3">{d.expensesByCategory.map((c) => <li key={c.category}><div className="flex justify-between text-sm"><span>{c.category}</span><b>{fmtMoney(c.total)}</b></div><div className="mt-1 h-2 rounded-full bg-sage-100"><motion.div initial={{ width: 0 }} animate={{ width: `${(c.total / d.expenses) * 100}%` }} className="h-full rounded-full bg-sage" /></div></li>)}</ul>}</Panel>
            </div>
          )}
        </StateView>
      </div>
      <div>
        <PageHeader title="Expenses" actions={<Button icon={Plus} onClick={() => setOpen(true)}>Add expense</Button>} />
        <DataTable state={expenses} rows={expenses.data?.data.items} empty="No expenses recorded" columns={[
          { header: 'Date', cell: (e) => fmtDate(e.date) }, { header: 'Title', cell: (e) => <b>{e.title}</b> }, { header: 'Category', cell: (e) => <Badge>{e.category}</Badge> },
          { header: 'Amount', cell: (e) => fmtMoney(e.amount) }, { header: '', className: 'text-right', cell: (e) => <Button size="sm" variant="ghost" className="text-tomato-700" onClick={() => remove(e)}>Delete</Button> },
        ]} />
        <Pagination meta={expenses.data?.meta} page={page} onPage={setPage} />
      </div>
      <AnimatedModal open={open} onClose={() => setOpen(false)} title="Add expense" width="max-w-md">{open && <ExpenseForm onDone={() => { setOpen(false); reloadAll(); }} />}</AnimatedModal>
    </PageTransition>
  );
}
