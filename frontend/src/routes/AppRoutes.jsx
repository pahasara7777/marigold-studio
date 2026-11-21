import { lazy, Suspense } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'motion/react';
import StoreLayout from '../components/layout/StoreLayout.jsx';
import AdminLayout from '../components/layout/AdminLayout.jsx';
import { GuestOnly, RequireAuth } from './guards.jsx';
import { LoadingAnimation } from '../components/ui/Feedback.jsx';

const L = (f) => lazy(f); // route-based code splitting
const Home = L(() => import('../pages/store/Home.jsx'));
const Shop = L(() => import('../pages/store/Shop.jsx'));
const ProductPage = L(() => import('../pages/store/Product.jsx'));
const Cart = L(() => import('../pages/store/Cart.jsx'));
const Checkout = L(() => import('../pages/store/Checkout.jsx'));
const Confirmation = L(() => import('../pages/store/Confirmation.jsx'));
const Book = L(() => import('../pages/store/Book.jsx'));
const Auth = L(() => import('../pages/store/Auth.jsx'));
const Account = L(() => import('../pages/store/Account.jsx'));
const NotFound = L(() => import('../pages/NotFound.jsx'));

const Dashboard = L(() => import('../pages/admin/Dashboard.jsx'));
const POS = L(() => import('../pages/admin/POS.jsx'));
const Calendar = L(() => import('../pages/admin/Calendar.jsx'));
const Orders = L(() => import('../pages/admin/Orders.jsx'));
const Products = L(() => import('../pages/admin/Products.jsx'));
const Inventory = L(() => import('../pages/admin/Inventory.jsx'));
const Services = L(() => import('../pages/admin/Services.jsx'));
const Clients = L(() => import('../pages/admin/Clients.jsx'));
const Staff = L(() => import('../pages/admin/Staff.jsx'));
const Finance = L(() => import('../pages/admin/Finance.jsx'));

const ALL_STAFF = ['admin', 'manager', 'stylist', 'cashier'];
const guard = (roles, el) => <RequireAuth roles={roles}>{el}</RequireAuth>;

export default function AppRoutes() {
  const loc = useLocation();
  return (
    <Suspense fallback={<LoadingAnimation />}>
      <AnimatePresence mode="wait" initial={false}>
        <Routes location={loc} key={loc.pathname.startsWith('/admin') ? 'admin' : 'store'}>
          <Route element={<StoreLayout />}>
            <Route index element={<Home />} />
            <Route path="shop" element={<Shop />} />
            <Route path="product/:slug" element={<ProductPage />} />
            <Route path="cart" element={<Cart />} />
            <Route path="book" element={<Book />} />
            <Route element={<GuestOnly />}>
              <Route path="login" element={<Auth mode="login" />} />
              <Route path="register" element={<Auth mode="register" />} />
              <Route path="forgot-password" element={<Auth mode="forgot" />} />
              <Route path="reset-password" element={<Auth mode="reset" />} />
            </Route>
            <Route element={<RequireAuth />}>
              <Route path="checkout" element={<Checkout />} />
              <Route path="order/:id" element={<Confirmation />} />
              <Route path="account/*" element={<Account />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Route>

          <Route path="admin" element={<RequireAuth roles={ALL_STAFF} />}>
            <Route element={<AdminLayout />}>
              <Route index element={<Dashboard />} />
              <Route path="pos" element={guard(['admin', 'manager', 'cashier'], <POS />)} />
              <Route path="calendar" element={<Calendar />} />
              <Route path="orders" element={guard(['admin', 'manager', 'cashier'], <Orders />)} />
              <Route path="products" element={guard(['admin', 'manager'], <Products />)} />
              <Route path="inventory" element={guard(['admin', 'manager'], <Inventory />)} />
              <Route path="services" element={guard(['admin', 'manager'], <Services />)} />
              <Route path="clients" element={<Clients />} />
              <Route path="staff" element={guard(['admin'], <Staff />)} />
              <Route path="finance" element={guard(['admin', 'manager'], <Finance />)} />
            </Route>
          </Route>
        </Routes>
      </AnimatePresence>
    </Suspense>
  );
}
