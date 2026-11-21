import { z } from 'zod';

const email = z.string().trim().toLowerCase().email('Enter a valid email');
const password = z.string().min(8, 'At least 8 characters').regex(/[A-Za-z]/, 'Include a letter').regex(/\d/, 'Include a number');

export const loginSchema = z.object({ email, password: z.string().min(1, 'Enter your password') });
export const registerSchema = z.object({ name: z.string().trim().min(2, 'Enter your name'), email, password });
export const forgotSchema = z.object({ email });
export const resetSchema = z.object({ password });
export const addressSchema = z.object({
  line1: z.string().trim().min(3, 'Enter your street address'),
  city: z.string().trim().min(2, 'Enter your city'),
  postcode: z.string().trim().max(20).optional(),
});
export const checkoutSchema = addressSchema.extend({ payment: z.enum(['card', 'cod', 'wallet']) });
export const profileSchema = z.object({ name: z.string().trim().min(2, 'Enter your name'), phone: z.string().trim().max(30).optional() });
export const productSchema = z.object({
  name: z.string().trim().min(2, 'Name is required'),
  category: z.enum(['Hair', 'Skin', 'Nails', 'Body', 'Tools', 'Gifts']),
  brand: z.string().trim().optional(),
  price: z.coerce.number({ invalid_type_error: 'Enter a price' }).min(0),
  stock: z.coerce.number().int().min(0).optional(),
  lowStockThreshold: z.coerce.number().int().min(0).optional(),
  cost: z.union([z.literal(''), z.coerce.number().min(0)]).optional(),
  compareAtPrice: z.union([z.literal(''), z.coerce.number().min(0)]).optional(),
  image: z.string().trim().max(300).refine((v) => !v || /^(\/|https?:\/\/)/.test(v), 'Use a path starting with / or a full https URL').optional(),
  description: z.string().trim().max(2000).optional(),
  isFeatured: z.boolean().optional(),
});
export const expenseSchema = z.object({ title: z.string().trim().min(2, 'Title is required'), category: z.string(), amount: z.coerce.number().min(0.01, 'Enter an amount') });
export const bookingSchema = z.object({ service: z.string().min(1, 'Choose a service'), stylist: z.string().min(1, 'Choose a stylist'), start: z.string().min(1, 'Choose a time') });
export const staffSchema = z.object({ name: z.string().trim().min(2), email, password, role: z.enum(['admin', 'manager', 'stylist', 'cashier']), title: z.string().optional() });

export const passwordStrength = (pw = '') => {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 12) s++;
  return s;
};
