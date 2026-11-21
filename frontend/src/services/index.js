import { http, unwrap } from '../api/client.js';

const g = (url, params) => unwrap(http.get(url, { params }));
const p = (url, body) => unwrap(http.post(url, body));
const pa = (url, body) => unwrap(http.patch(url, body));
const d = (url) => unwrap(http.delete(url));

export const authApi = {
  login: (b) => p('/auth/login', b),
  register: (b) => p('/auth/register', b),
  logout: () => p('/auth/logout'),
  me: () => g('/auth/me'),
  forgot: (b) => p('/auth/forgot-password', b),
  reset: (b) => p('/auth/reset-password', b),
  updateProfile: (b) => pa('/auth/me', b),
  addAddress: (b) => p('/auth/me/addresses', b),
  removeAddress: (id) => d(`/auth/me/addresses/${id}`),
  toggleWishlist: (id) => p(`/auth/me/wishlist/${id}`),
};
export const productApi = {
  list: (params) => g('/products', params),
  get: (id) => g(`/products/${id}`),
  create: (b) => p('/products', b),
  update: (id, b) => pa(`/products/${id}`, b),
  archive: (id) => d(`/products/${id}`),
};
export const serviceApi = { list: () => g('/services'), create: (b) => p('/services', b), update: (id, b) => pa(`/services/${id}`, b) };
export const orderApi = {
  checkout: (b) => p('/orders', b),
  mine: (params) => g('/orders/mine', params),
  get: (id) => g(`/orders/${id}`),
  cancel: (id) => p(`/orders/${id}/cancel`),
  list: (params) => g('/orders', params),
  setStatus: (id, status) => pa(`/orders/${id}/status`, { status }),
  posSale: (b) => p('/pos/sales', b),
};
export const bookingApi = {
  list: (params) => g('/bookings', params),
  create: (b) => p('/bookings', b),
  setStatus: (id, status) => pa(`/bookings/${id}/status`, { status }),
};
export const peopleApi = {
  clients: (params) => g('/clients', params),
  staff: () => g('/staff'),
  stylists: () => g('/stylists'),
  createStaff: (b) => p('/staff', b),
  updateStaff: (id, b) => pa(`/staff/${id}`, b),
};
export const inventoryApi = { adjust: (b) => p('/inventory/adjust', b), movements: (params) => g('/inventory/movements', params) };
export const financeApi = {
  summary: (params) => g('/finance/summary', params),
  expenses: (params) => g('/finance/expenses', params),
  addExpense: (b) => p('/finance/expenses', b),
  deleteExpense: (id) => d(`/finance/expenses/${id}`),
};
export const dashboardApi = { get: () => g('/dashboard') };
