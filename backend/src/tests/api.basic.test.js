// These tests need no database: they cover routing, validation, auth gates and security middleware.
import { describe, it, expect } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createApp } from '../app.js';
import { escapeRegex, paginate } from '../utils/http.js';
import * as v from '../validators/index.js';

const app = createApp();
const api = (p) => `/api/v1${p}`;

describe('routing & envelope', () => {
  it('returns a standard 404 envelope', async () => {
    const res = await request(app).get(api('/nope'));
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ success: false, errorCode: 'ROUTE_NOT_FOUND' });
  });
  it('health reports degraded when the database is down', async () => {
    const res = await request(app).get(api('/health'));
    expect(res.status).toBe(503);
    expect(res.body.data.db).not.toBe('connected');
  });
  it('rejects malformed JSON safely', async () => {
    const res = await request(app).post(api('/auth/login')).set('Content-Type', 'application/json').send('{bad');
    expect(res.status).toBe(400);
    expect(res.body.errorCode).toBe('INVALID_JSON');
  });
  it('sets security headers and a request id', async () => {
    const res = await request(app).get(api('/health'));
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-request-id']).toBeTruthy();
  });
});

describe('validation', () => {
  it('rejects a weak password on register', async () => {
    const res = await request(app).post(api('/auth/register')).send({ name: 'Ann Lee', email: 'ann@example.com', password: 'short' });
    expect(res.status).toBe(400);
    expect(res.body.errorCode).toBe('VALIDATION_ERROR');
    expect(res.body.details[0].field).toBe('password');
  });
  it('rejects an invalid email on login', async () => {
    const res = await request(app).post(api('/auth/login')).send({ email: 'nope', password: 'x' });
    expect(res.status).toBe(400);
  });
  it('never echoes stack traces', async () => {
    const res = await request(app).post(api('/auth/login')).send({});
    expect(JSON.stringify(res.body)).not.toMatch(/at .*\.js/);
  });
});

describe('authentication gates', () => {
  const protectedRoutes = [
    ['get', '/auth/me'], ['get', '/orders'], ['post', '/orders'], ['post', '/pos/sales'],
    ['get', '/finance/summary'], ['get', '/dashboard'], ['post', '/products'], ['get', '/clients'], ['post', '/inventory/adjust'],
  ];
  it.each(protectedRoutes)('%s %s requires a token', async (method, path) => {
    const res = await request(app)[method](api(path)).send({});
    expect(res.status).toBe(401);
  });
  it('rejects a token signed with the wrong secret', async () => {
    const bad = jwt.sign({ sub: '64b000000000000000000001', role: 'admin' }, 'wrong-secret-wrong-secret');
    const res = await request(app).get(api('/dashboard')).set('Authorization', `Bearer ${bad}`);
    expect(res.status).toBe(401);
    expect(res.body.errorCode).toBe('TOKEN_INVALID');
  });
  it('rejects an unsigned (alg none) token', async () => {
    const none = Buffer.from('{"alg":"none","typ":"JWT"}').toString('base64url') + '.' + Buffer.from('{"sub":"1","role":"admin"}').toString('base64url') + '.';
    const res = await request(app).get(api('/dashboard')).set('Authorization', `Bearer ${none}`);
    expect(res.status).toBe(401);
  });
  it('refresh without a cookie is 401', async () => {
    const res = await request(app).post(api('/auth/refresh'));
    expect(res.status).toBe(401);
  });
  it('refresh from a foreign origin is blocked (CSRF)', async () => {
    const res = await request(app).post(api('/auth/refresh')).set('Origin', 'https://evil.example').set('Cookie', 'refresh_token=x');
    expect(res.status).toBe(403);
  });
});

describe('input hardening', () => {
  it('strips $-operators from the body (NoSQL injection)', async () => {
    const res = await request(app).post(api('/auth/login')).send({ email: { $gt: '' }, password: { $gt: '' } });
    expect(res.status).toBe(400); // operators removed -> fields missing -> validation error, never reaches the database
  });
  it('escapes regex input', () => {
    expect(escapeRegex('a.*(b)')).toBe('a\\.\\*\\(b\\)');
  });
  it('paginate clamps limit and ignores unknown sort fields', () => {
    const p = paginate({ page: '-4', limit: '9999', sort: 'passwordHash' }, { allowedSort: ['price'] });
    expect(p).toMatchObject({ page: 1, limit: 100, sort: '-createdAt' });
  });
  it('checkout schema rejects client-supplied prices and bad qty', () => {
    const ok = v.order.checkout.safeParse({ items: [{ product: 'a'.repeat(24), qty: 2, price: 0 }], payment: 'card', address: { line1: '1 High St', city: 'Colombo' } });
    expect(ok.success).toBe(true);
    expect(ok.data.items[0].price).toBeUndefined(); // stripped: server decides price
    expect(v.order.checkout.safeParse({ items: [{ product: 'a'.repeat(24), qty: 0 }], payment: 'card', address: { line1: 'x1 st', city: 'CMB' } }).success).toBe(false);
  });
});
