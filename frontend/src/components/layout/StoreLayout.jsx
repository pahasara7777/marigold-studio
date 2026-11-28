import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useScroll, useSpring } from 'motion/react';
import { Heart, LayoutDashboard, LogOut, Menu, ShoppingBag, User, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useCart } from '../../contexts/CartContext.jsx';
import { dropdown } from '../../animations/variants.js';
import { ErrorBoundary } from '../common/ErrorBoundary.jsx';
import { cx } from '../../utils/format.js';
import { AnnouncementBar, BackToTop } from '../home/Sections.jsx';

const links = [['/shop', 'Shop'], ['/book', 'Book a service'], ['/shop?category=Hair', 'Hair'], ['/shop?category=Skin', 'Skin']];

export const Logo = () => (
  <Link to="/" className="flex items-center gap-2.5 font-display text-xl font-medium tracking-tight" aria-label="Marigold Studio home">
    <img src="/images/logo-mark.png" alt="" className="h-9 w-9 rounded-[var(--radius-md)]" /> Marigold Studio
  </Link>
);


function AccountMenu() {
  const { user, logout, isStaff } = useAuth();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => setOpen(false), [loc.pathname]);
  if (!user) return <Link to="/login" className="hidden h-10 items-center rounded-[var(--radius-md)] px-3 text-sm font-semibold hover:bg-sage-100 sm:flex">Sign in</Link>;
  return (
    <div className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" aria-label="Account menu" className="grid h-10 w-10 place-items-center rounded-full bg-sage text-sm font-bold hover:bg-sage-300">
        {user.name[0].toUpperCase()}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div role="menu" variants={dropdown} initial="hidden" animate="show" exit="exit" className="absolute right-0 top-12 z-40 w-56 rounded-[var(--radius-md)] border border-sage-300 bg-off p-1.5 shadow-pop">
            <p className="truncate px-3 py-2 text-xs text-muted">{user.email}</p>
            {[['/account', 'My account', User], ['/account/wishlist', 'Wishlist', Heart], ...(isStaff ? [['/admin', 'Admin dashboard', LayoutDashboard]] : [])].map(([to, label, Icon]) => (
              <Link key={to} role="menuitem" to={to} className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium hover:bg-sage-100"><Icon size={16} />{label}</Link>
            ))}
            <button role="menuitem" onClick={logout} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-tomato-700 hover:bg-tomato-50"><LogOut size={16} />Sign out</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function StoreLayout() {
  const { count } = useCart();
  const [menu, setMenu] = useState(false);
  const loc = useLocation();
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 24 });
  useEffect(() => { setMenu(false); window.scrollTo(0, 0); }, [loc.pathname]);

  return (
    <div className="store flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70] focus:rounded-md focus:bg-ink focus:px-3 focus:py-2 focus:text-off">Skip to content</a>
      <AnnouncementBar />
      <header className="sticky top-0 z-30 border-b border-sage-300 bg-off/95 backdrop-blur-sm">
        <motion.div style={{ scaleX: progress }} className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-tomato" />
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6">
          <button className="grid h-10 w-10 place-items-center rounded-md hover:bg-sage-100 md:hidden" onClick={() => setMenu((m) => !m)} aria-label="Toggle menu" aria-expanded={menu}>{menu ? <X size={20} /> : <Menu size={20} />}</button>
          <Logo />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {links.map(([to, label]) => (
              <NavLink key={to} to={to} end className={({ isActive }) => cx('relative rounded-md px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] transition-colors hover:bg-sage-100', isActive && !to.includes('?') && 'bg-sage-100 text-sage-700')}>{label}</NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <Link to="/account/wishlist" aria-label="Wishlist" className="hidden h-10 w-10 place-items-center rounded-md hover:bg-sage-100 sm:grid"><Heart size={20} /></Link>
            <Link to="/cart" aria-label={`Cart, ${count} items`} className="relative grid h-10 w-10 place-items-center rounded-md hover:bg-sage-100">
              <ShoppingBag size={20} />
              <AnimatePresence>
                {count > 0 && <motion.span key={count} initial={{ scale: 0.4 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-tomato px-1 text-[11px] font-bold text-off">{count}</motion.span>}
              </AnimatePresence>
            </Link>
            <AccountMenu />
          </div>
        </div>
        <AnimatePresence>
          {menu && (
            <motion.nav initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t border-sage-300 md:hidden" aria-label="Mobile">
              <div className="space-y-1 p-3">
                {[...links, ['/login', 'Sign in'], ['/account', 'My account']].map(([to, label]) => <Link key={label} to={to} className="block rounded-md px-3 py-3 text-base font-semibold hover:bg-sage-100">{label}</Link>)}
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      <main id="main" className="flex-1"><ErrorBoundary resetKey={loc.pathname}><Outlet /></ErrorBoundary></main>

      <BackToTop />
      <footer className="mt-20 bg-ink text-off">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4">
          <div className="space-y-4 md:col-span-2"><img src="/images/logo.jpg" alt="Marigold Studio Saloon" className="h-44 w-44 rounded-[var(--radius-md)]" /><p className="max-w-sm text-sm leading-relaxed text-sage-300">Professional hair, skin and nail care from the products our stylists use every day.</p><Link to="/book" className="inline-flex h-10 items-center rounded-[var(--radius-md)] bg-tomato px-4 text-sm font-bold text-off transition-colors hover:bg-tomato-700">Book a visit</Link></div>
          <div><h3 className="mb-3 text-sm font-bold">Shop</h3><ul className="space-y-2 text-sm text-sage-300">{['Hair', 'Skin', 'Nails'].map((c) => <li key={c}><Link className="hover:text-off" to={`/shop?category=${c}`}>{c}</Link></li>)}</ul></div>
          <div><h3 className="mb-3 text-sm font-bold">Studio</h3><ul className="space-y-2 text-sm text-sage-300"><li><Link className="hover:text-off" to="/book">Book a service</Link></li><li><Link className="hover:text-off" to="/account">My account</Link></li></ul></div>
        </div>
        <p className="border-t border-white/10 py-5 text-center text-xs text-sage-300">© {new Date().getFullYear()} Marigold Studio</p>
      </footer>
    </div>
  );
}
