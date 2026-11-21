import { z } from 'zod';
import {
  BOOKING_STATUS, EXPENSE_CATEGORIES, ORDER_STATUS, PAYMENT_METHODS, PRODUCT_CATEGORIES, SERVICE_CATEGORIES, STAFF_ROLES,
} from '../constants/index.js';

const id = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
const money = z.coerce.number().min(0).max(1_000_000);
const text = (max = 120) => z.string().trim().max(max);
const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72)
  .regex(/[A-Za-z]/, 'Password needs a letter')
  .regex(/\d/, 'Password needs a number');

export const idParam = { params: z.object({ id }) };

export const auth = {
  register: z.object({
    name: text(80).min(2),
    email: z.string().trim().toLowerCase().email().max(120),
    password,
    phone: text(30).optional(),
  }),
  login: z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(72) }),
  forgot: z.object({ email: z.string().trim().toLowerCase().email() }),
  reset: z.object({ token: z.string().min(20).max(200), password }),
  profile: z.object({ name: text(80).min(2).optional(), phone: text(30).optional() }),
  address: z.object({
    label: text(40).optional(),
    line1: text(120).min(3),
    city: text(60).min(2),
    postcode: text(20).optional(),
    isDefault: z.boolean().optional(),
  }),
};

export const listQuery = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  sort: z.string().max(30).optional(),
  q: z.string().trim().max(60).optional(),
});

export const product = {
  list: listQuery.extend({
    category: z.enum(PRODUCT_CATEGORIES).optional(),
    minPrice: z.coerce.number().min(0).optional(),
    maxPrice: z.coerce.number().min(0).optional(),
    featured: z.enum(['true', 'false']).optional(),
    lowStock: z.enum(['true']).optional(),
    all: z.enum(['true']).optional(),
  }),
  body: z.object({
    name: text(120).min(2),
    sku: text(40).optional(),
    category: z.enum(PRODUCT_CATEGORIES),
    brand: text(60).optional(),
    description: text(2000).optional(),
    price: money,
    compareAtPrice: money.optional(),
    cost: money.optional(),
    stock: z.coerce.number().int().min(0).max(1_000_000).optional(),
    lowStockThreshold: z.coerce.number().int().min(0).optional(),
    tone: text(9).optional(),
    image: text(300).optional(),
    isActive: z.boolean().optional(),
    isFeatured: z.boolean().optional(),
  }),
};

const lines = z
  .array(z.object({ product: id, qty: z.coerce.number().int().min(1).max(99) }))
  .min(1)
  .max(50);

export const order = {
  checkout: z.object({
    items: lines,
    payment: z.enum(['card', 'cod', 'wallet']),
    address: z.object({ line1: text(120).min(3), city: text(60).min(2), postcode: text(20).optional() }),
    note: text(300).optional(),
  }),
  pos: z.object({
    items: lines,
    payment: z.enum(PAYMENT_METHODS),
    discount: money.optional(),
    client: id.optional(),
  }),
  status: z.object({ status: z.enum(ORDER_STATUS) }),
  list: listQuery.extend({ status: z.enum(ORDER_STATUS).optional(), source: z.enum(['web', 'pos']).optional() }),
};

export const service = {
  body: z.object({
    name: text(100).min(2),
    category: z.enum(SERVICE_CATEGORIES),
    durationMin: z.coerce.number().int().min(5).max(600),
    price: money,
    isActive: z.boolean().optional(),
  }),
};

export const booking = {
  create: z.object({
    client: id.optional(),
    service: id,
    stylist: id,
    start: z.coerce.date(),
    note: text(300).optional(),
  }),
  status: z.object({ status: z.enum(BOOKING_STATUS) }),
  list: listQuery.extend({
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
    stylist: id.optional(),
    status: z.enum(BOOKING_STATUS).optional(),
  }),
};

export const staff = {
  create: z.object({
    name: text(80).min(2),
    email: z.string().trim().toLowerCase().email(),
    password,
    role: z.enum(STAFF_ROLES),
    title: text(60).optional(),
    commissionPct: z.coerce.number().min(0).max(100).optional(),
  }),
  update: z.object({
    name: text(80).min(2).optional(),
    role: z.enum(STAFF_ROLES).optional(),
    title: text(60).optional(),
    commissionPct: z.coerce.number().min(0).max(100).optional(),
    isActive: z.boolean().optional(),
  }),
};

export const inventory = {
  adjust: z.object({
    product: id,
    delta: z.coerce.number().int().refine((n) => n !== 0, 'Change cannot be zero').refine((n) => Math.abs(n) <= 100000),
    reason: z.enum(['restock', 'adjustment', 'damage', 'return']),
  }),
};

export const expense = {
  body: z.object({
    title: text(120).min(2),
    category: z.enum(EXPENSE_CATEGORIES).optional(),
    amount: money,
    date: z.coerce.date().optional(),
  }),
};
