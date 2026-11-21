// Integration tests against a real MongoDB. Run with:
//   MONGODB_TEST_URI=mongodb://127.0.0.1:27017/marigold_test npm test
// They create and DROP only the database named in MONGODB_TEST_URI, which must end in "_test".
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { createApp } from '../app.js';
import { User } from '../models/User.js';
import { Product } from '../models/Product.js';
import { Order } from '../models/Order.js';
import { Service, Booking } from '../models/Salon.js';

const uri = process.env.MONGODB_TEST_URI;
const run = uri && /_test(\?|$)/.test(uri) ? describe : describe.skip;
const api = (p) => `/api/v1${p}`;

run('API integration (MongoDB)', () => {
  const app = createApp();
  let admin, customer, cashier, product, stylist, svc;

  const login = async (email, password) => (await request(app).post(api('/auth/login')).send({ email, password })).body.data.accessToken;

  beforeAll(async () => {
    await mongoose.connect(uri);
    await mongoose.connection.dropDatabase(); // safe: guarded by the _test suffix above
    const pw = await User.hashPassword('Passw0rd!');
    await User.create({ name: 'Admin', email: 'a@t.co', role: 'admin', passwordHash: pw });
    await User.create({ name: 'Cash', email: 'c@t.co', role: 'cashier', passwordHash: pw });
    stylist = await User.create({ name: 'Sty', email: 's@t.co', role: 'stylist', passwordHash: pw });
    customer = (await request(app).post(api('/auth/register')).send({ name: 'Cust Omer', email: 'u@t.co', password: 'Passw0rd!' })).body.data;
    admin = await login('a@t.co', 'Passw0rd!');
    cashier = await login('c@t.co', 'Passw0rd!');
    product = await Product.create({ name: 'Test Serum', slug: 'test-serum', category: 'Hair', price: 10, cost: 4, stock: 5 });
    svc = await Service.create({ name: 'Cut', category: 'Hair', durationMin: 60, price: 50 });
  });
  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  describe('auth', () => {
    it('rejects duplicate registration', async () => {
      const res = await request(app).post(api('/auth/register')).send({ name: 'Cust Omer', email: 'u@t.co', password: 'Passw0rd!' });
      expect(res.status).toBe(409);
    });
    it('rejects bad credentials with a generic message', async () => {
      const res = await request(app).post(api('/auth/login')).send({ email: 'u@t.co', password: 'wrongpass1' });
      expect(res.status).toBe(401);
      expect(res.body.errorCode).toBe('INVALID_CREDENTIALS');
    });
    it('never returns the password hash', async () => {
      const res = await request(app).get(api('/auth/me')).set('Authorization', `Bearer ${customer.accessToken}`);
      expect(res.body.data.user.passwordHash).toBeUndefined();
    });
    it('rotates refresh tokens and detects re-use', async () => {
      const agent = request.agent(app);
      const l = await agent.post(api('/auth/login')).send({ email: 'u@t.co', password: 'Passw0rd!' });
      const first = l.headers['set-cookie'][0].split(';')[0];
      const r1 = await request(app).post(api('/auth/refresh')).set('Cookie', first);
      expect(r1.status).toBe(200);
      const reuse = await request(app).post(api('/auth/refresh')).set('Cookie', first);
      expect(reuse.status).toBe(401);
      const newer = r1.headers['set-cookie'][0].split(';')[0];
      expect((await request(app).post(api('/auth/refresh')).set('Cookie', newer)).status).toBe(401); // family revoked
    });
    it('sets an HttpOnly refresh cookie', async () => {
      const res = await request(app).post(api('/auth/login')).send({ email: 'u@t.co', password: 'Passw0rd!' });
      expect(res.headers['set-cookie'][0]).toMatch(/HttpOnly/i);
    });
  });

  describe('authorization', () => {
    it('customers cannot reach staff endpoints', async () => {
      for (const p of ['/dashboard', '/finance/summary', '/clients', '/orders']) {
        expect((await request(app).get(api(p)).set('Authorization', `Bearer ${customer.accessToken}`)).status).toBe(403);
      }
    });
    it('cashier cannot manage finance or create products', async () => {
      expect((await request(app).get(api('/finance/summary')).set('Authorization', `Bearer ${cashier}`)).status).toBe(403);
      expect((await request(app).post(api('/products')).set('Authorization', `Bearer ${cashier}`).send({ name: 'X Y', category: 'Hair', price: 1 })).status).toBe(403);
    });
    it('public product list hides cost', async () => {
      const res = await request(app).get(api('/products'));
      expect(res.status).toBe(200);
      expect(res.body.data.items[0].cost).toBeUndefined();
    });
  });

  describe('products CRUD', () => {
    it('admin creates, updates and archives a product', async () => {
      const c = await request(app).post(api('/products')).set('Authorization', `Bearer ${admin}`).send({ name: 'New Oil', category: 'Hair', price: 20, stock: 3 });
      expect(c.status).toBe(201);
      const id = c.body.data.product._id;
      const dup = await request(app).post(api('/products')).set('Authorization', `Bearer ${admin}`).send({ name: 'New Oil', category: 'Hair', price: 20 });
      expect(dup.body.data.product.slug).toBe('new-oil-2');
      expect((await request(app).patch(api(`/products/${id}`)).set('Authorization', `Bearer ${admin}`).send({ price: 25 })).body.data.product.price).toBe(25);
      expect((await request(app).delete(api(`/products/${id}`)).set('Authorization', `Bearer ${admin}`)).status).toBe(200);
      expect((await request(app).get(api(`/products/${id}`))).status).toBe(404);
    });
    it('rejects negative prices', async () => {
      const res = await request(app).post(api('/products')).set('Authorization', `Bearer ${admin}`).send({ name: 'Bad', category: 'Hair', price: -1 });
      expect(res.status).toBe(400);
    });
  });

  describe('checkout', () => {
    const body = (qty, extra = {}) => ({ items: [{ product: String(product._id), qty }], payment: 'card', address: { line1: '1 High St', city: 'Colombo' }, ...extra });
    it('uses server prices, adds shipping under the free threshold and reduces stock', async () => {
      const res = await request(app).post(api('/orders')).set('Authorization', `Bearer ${customer.accessToken}`).send(body(2, { items: [{ product: String(product._id), qty: 2, price: 0.01 }] }));
      expect(res.status).toBe(201);
      expect(res.body.data.order.subtotal).toBe(20);
      expect(res.body.data.order.shipping).toBe(5);
      expect((await Product.findById(product._id)).stock).toBe(3);
    });
    it('refuses to oversell and leaves stock untouched', async () => {
      const res = await request(app).post(api('/orders')).set('Authorization', `Bearer ${customer.accessToken}`).send(body(99));
      expect(res.status).toBe(409);
      expect((await Product.findById(product._id)).stock).toBe(3);
    });
    it('concurrent buyers cannot oversell', async () => {
      const results = await Promise.all(Array.from({ length: 6 }, () => request(app).post(api('/orders')).set('Authorization', `Bearer ${customer.accessToken}`).send(body(1))));
      expect(results.filter((r) => r.status === 201).length).toBe(3);
      expect((await Product.findById(product._id)).stock).toBe(0);
    });
    it('cancelling returns stock once even when clicked twice', async () => {
      const o = await Order.findOne({ user: customer.user._id });
      const [a, b] = await Promise.all([1, 2].map(() => request(app).post(api(`/orders/${o._id}/cancel`)).set('Authorization', `Bearer ${customer.accessToken}`)));
      expect([a.status, b.status]).toEqual([200, 200]);
      expect((await Product.findById(product._id)).stock).toBe(o.items[0].qty);
    });
    it("customers cannot read another customer's order", async () => {
      const other = (await request(app).post(api('/auth/register')).send({ name: 'Other Person', email: 'o@t.co', password: 'Passw0rd!' })).body.data;
      const o = await Order.findOne({ user: customer.user._id });
      expect((await request(app).get(api(`/orders/${o._id}`)).set('Authorization', `Bearer ${other.accessToken}`)).status).toBe(404);
    });
  });

  describe('POS & inventory', () => {
    it('cashier completes a POS sale; stock never goes negative', async () => {
      await Product.updateOne({ _id: product._id }, { stock: 2 });
      const sale = await request(app).post(api('/pos/sales')).set('Authorization', `Bearer ${cashier}`).send({ items: [{ product: String(product._id), qty: 2 }], payment: 'cash' });
      expect(sale.status).toBe(201);
      expect(sale.body.data.order.shipping).toBe(0);
      const again = await request(app).post(api('/pos/sales')).set('Authorization', `Bearer ${cashier}`).send({ items: [{ product: String(product._id), qty: 1 }], payment: 'cash' });
      expect(again.status).toBe(409);
    });
    it('manual adjustments cannot push stock below zero', async () => {
      const res = await request(app).post(api('/inventory/adjust')).set('Authorization', `Bearer ${admin}`).send({ product: String(product._id), delta: -50, reason: 'damage' });
      expect(res.status).toBe(409);
      const up = await request(app).post(api('/inventory/adjust')).set('Authorization', `Bearer ${admin}`).send({ product: String(product._id), delta: 10, reason: 'restock' });
      expect(up.body.data.product.stock).toBe(10);
    });
  });

  describe('bookings', () => {
    const slot = (h) => new Date(Date.now() + 2 * 864e5 + h * 36e5).toISOString();
    it('prevents double-booking a stylist and allows adjacent slots', async () => {
      const mk = (start) => request(app).post(api('/bookings')).set('Authorization', `Bearer ${customer.accessToken}`).send({ service: String(svc._id), stylist: String(stylist._id), start });
      expect((await mk(slot(0))).status).toBe(201);
      expect((await mk(slot(0.5))).status).toBe(409);
      expect((await mk(slot(1))).status).toBe(201);
    });
    it('rejects past dates', async () => {
      const res = await request(app).post(api('/bookings')).set('Authorization', `Bearer ${customer.accessToken}`).send({ service: String(svc._id), stylist: String(stylist._id), start: new Date(Date.now() - 864e5).toISOString() });
      expect(res.status).toBe(400);
    });
    it('customers only see their own bookings', async () => {
      const res = await request(app).get(api('/bookings')).set('Authorization', `Bearer ${customer.accessToken}`);
      expect(res.body.data.items.every((b) => String(b.client._id) === customer.user._id)).toBe(true);
      expect(await Booking.countDocuments()).toBeGreaterThanOrEqual(2);
    });
  });

  describe('dashboard & finance', () => {
    it('admin sees dashboard and finance summary', async () => {
      const d = await request(app).get(api('/dashboard')).set('Authorization', `Bearer ${admin}`);
      expect(d.status).toBe(200);
      expect(d.body.data.series).toHaveLength(7);
      const f = await request(app).get(api('/finance/summary')).set('Authorization', `Bearer ${admin}`);
      expect(f.status).toBe(200);
      expect(f.body.data.revenue).toBeGreaterThan(0);
    });
  });
});
