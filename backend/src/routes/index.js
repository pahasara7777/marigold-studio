import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { authLimiter, authenticate, authorize, optionalAuth, requireRole, validate } from '../middleware/index.js';
import * as v from '../validators/index.js';
import * as A from '../controllers/auth.controller.js';
import * as C from '../controllers/catalog.controller.js';
import * as O from '../controllers/order.controller.js';
import * as S from '../controllers/salon.controller.js';
import { dbState } from '../config/db.js';

const r = Router();
const P = v.idParam;

r.get('/health', (_req, res) => {
  const up = mongoose.connection.readyState === 1;
  res.status(up ? 200 : 503).json({ success: up, data: { status: up ? 'ok' : 'degraded', db: dbState(), uptime: Math.round(process.uptime()) } });
});

/* Auth */
r.post('/auth/register', authLimiter, validate({ body: v.auth.register }), A.register);
r.post('/auth/login', authLimiter, validate({ body: v.auth.login }), A.login);
r.post('/auth/refresh', authLimiter, A.refresh);
r.post('/auth/logout', A.logout);
r.post('/auth/forgot-password', authLimiter, validate({ body: v.auth.forgot }), A.forgot);
r.post('/auth/reset-password', authLimiter, validate({ body: v.auth.reset }), A.reset);
r.get('/auth/me', authenticate, A.me);
r.patch('/auth/me', authenticate, validate({ body: v.auth.profile }), A.updateProfile);
r.post('/auth/me/addresses', authenticate, validate({ body: v.auth.address }), A.addAddress);
r.delete('/auth/me/addresses/:id', authenticate, validate(P), A.removeAddress);
r.post('/auth/me/wishlist/:id', authenticate, validate(P), A.toggleWishlist);

/* Catalog */
r.get('/products', optionalAuth, validate({ query: v.product.list }), C.listProducts);
r.get('/products/:id', optionalAuth, C.getProduct);
r.post('/products', authenticate, authorize('products:write'), validate({ body: v.product.body }), C.createProduct);
r.patch('/products/:id', authenticate, authorize('products:write'), validate({ ...P, body: v.product.body.partial() }), C.updateProduct);
r.delete('/products/:id', authenticate, authorize('products:write'), validate(P), C.deleteProduct);

r.get('/services', optionalAuth, C.listServices);
r.post('/services', authenticate, authorize('services:write'), validate({ body: v.service.body }), C.createService);
r.patch('/services/:id', authenticate, authorize('services:write'), validate({ ...P, body: v.service.body.partial() }), C.updateService);

/* Orders & POS */
r.post('/orders', authenticate, validate({ body: v.order.checkout }), O.checkout);
r.get('/orders/mine', authenticate, validate({ query: v.listQuery }), O.myOrders);
r.post('/orders/:id/cancel', authenticate, validate(P), O.cancelMine);
r.get('/orders', authenticate, authorize('orders:manage'), validate({ query: v.order.list }), O.listOrders);
r.get('/orders/:id', authenticate, validate(P), O.getOrder);
r.patch('/orders/:id/status', authenticate, authorize('orders:manage'), validate({ ...P, body: v.order.status }), O.updateStatus);
r.post('/pos/sales', authenticate, authorize('pos:sell'), validate({ body: v.order.pos }), O.posSale);

/* Bookings */
r.get('/bookings', authenticate, validate({ query: v.booking.list }), S.listBookings);
r.post('/bookings', authenticate, validate({ body: v.booking.create }), S.makeBooking);
r.patch('/bookings/:id/status', authenticate, validate({ ...P, body: v.booking.status }), S.setBookingStatus);
r.patch('/bookings/:id/reschedule', authenticate, authorize('bookings:manage'), validate({ ...P, body: z.object({ start: z.coerce.date() }) }), S.rescheduleBooking);

/* People */
r.get('/clients', authenticate, authorize('clients:read'), validate({ query: v.listQuery }), S.listClients);
r.get('/stylists', S.listStylists);
r.get('/staff', authenticate, requireRole('admin', 'manager', 'stylist', 'cashier'), S.listStaff);
r.post('/staff', authenticate, authorize('staff:manage'), validate({ body: v.staff.create }), S.createStaff);
r.patch('/staff/:id', authenticate, authorize('staff:manage'), validate({ ...P, body: v.staff.update }), S.updateStaff);

/* Inventory & finance */
r.post('/inventory/adjust', authenticate, authorize('inventory:manage'), validate({ body: v.inventory.adjust }), S.adjustStock);
r.get('/inventory/movements', authenticate, authorize('inventory:manage'), validate({ query: v.listQuery }), S.listMovements);
r.get('/finance/summary', authenticate, authorize('finance:read'), S.financeSummary);
r.get('/finance/expenses', authenticate, authorize('finance:read'), validate({ query: v.listQuery }), S.listExpenses);
r.post('/finance/expenses', authenticate, authorize('finance:read'), validate({ body: v.expense.body }), S.addExpense);
r.delete('/finance/expenses/:id', authenticate, authorize('finance:read'), validate(P), S.deleteExpense);
r.get('/dashboard', authenticate, authorize('dashboard:read'), S.dashboard);

export default r;
