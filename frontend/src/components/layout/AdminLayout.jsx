import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Boxes, CalendarDays, CircleDollarSign, LayoutDashboard, LogOut, Menu, Package, Receipt, Scissors, ShoppingCart, Store, UserCog, Users, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { ErrorBoundary } from '../common/ErrorBoundary.jsx';
import { cx } from '../../utils/format.js';

// `roles` mirrors the server's PERMISSIONS map. It only hides links; the API enforces access.
const NAV = [
  ['/admin', 'Overview', LayoutDashboard, ['admin', 'manager', 'stylist', 'cashier'], true],
  ['/admin/pos', 'Point of sale', ShoppingCart, ['admin', 'manager', 'cashier']],
  ['/admin/calendar', 'Calendar', CalendarDays, ['admin', 'manager', 'stylist', 'cashier']],
  ['/admin/orders', 'Online orders', Receipt, ['admin', 'manager', 'cashier']],
  ['/admin/products', 'Products', Package, ['admin', 'manager']],
  ['/admin/inventory', 'Inventory', Boxes, ['admin', 'manager']],
  ['/admin/services', 'Services', Scissors, ['admin', 'manager']],
  ['/admin/clients', 'Clients', Users, ['admin', 'manager', 'stylist', 'cashier']],
  ['/admin/staff', 'Staff', UserCog, ['admin']],
  ['/admin/finance', 'Finance', CircleDollarSign, ['admin', 'manager']],
];

function Nav({ onNavigate }) {
  const { user } = useAuth();
  return (
    <nav className="space-y-1" aria-label="Admin">
      {NAV.filter((n) => n[3].includes(user.role)).map(([to, label, Icon, , end]) => (
        <NavLink key={to} to={to} end={end} onClick={onNavigate}
          className={({ isActive }) => cx('relative flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-sm font-semibold transition-colors', isActive ? 'text-off' : 'hover:bg-sage-100')}>
          {({ isActive }) => (<>
            {isActive && <motion.span layoutId="admin-active" className="absolute inset-0 rounded-[var(--radius-md)] bg-ink" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
            <Icon size={18} className="relative" /><span className="relative">{label}</span>
          </>)}
        </NavLink>
      ))}
    </nav>
  );
}

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => setOpen(false), [loc.pathname]);

  const side = (
    <div className="flex h-full flex-col gap-6 p-4">
      <Link to="/admin" className="flex items-center gap-2 px-2 font-display text-lg font-extrabold"><span className="grid h-8 w-8 place-items-center rounded-full bg-tomato text-sm text-off">M</span>Marigold</Link>
      <div className="flex-1 overflow-y-auto"><Nav onNavigate={() => setOpen(false)} /></div>
      <div className="space-y-1 border-t border-sage-300 pt-4">
        <Link to="/" className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-semibold hover:bg-sage-100"><Store size={18} />View storefront</Link>
        <button onClick={logout} className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-semibold text-tomato-700 hover:bg-tomato-50"><LogOut size={18} />Sign out</button>
        <p className="px-3 pt-2 text-xs text-muted">{user.name} · {user.role}</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-sage-50">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-sage-300 bg-off lg:block">{side}</aside>
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-sage-300 bg-off px-4 lg:hidden">
        <button onClick={() => setOpen(true)} aria-label="Open menu" className="grid h-10 w-10 place-items-center rounded-md hover:bg-sage-100"><Menu size={20} /></button>
        <span className="font-display font-extrabold">Marigold Admin</span>
      </header>
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} />
            <motion.aside initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }} className="relative h-full w-72 bg-off shadow-pop">
              <button onClick={() => setOpen(false)} aria-label="Close menu" className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-md hover:bg-sage-100"><X size={18} /></button>
              {side}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
      <main className="px-4 py-6 sm:px-8 lg:ml-64"><ErrorBoundary resetKey={loc.pathname}><Outlet /></ErrorBoundary></main>
    </div>
  );
}
