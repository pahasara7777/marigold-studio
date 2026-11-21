import { ApiError } from '../utils/ApiError.js';
import { asyncHandler, created, ok, pageMeta, paginate } from '../utils/http.js';
import { Order } from '../models/Order.js';
import * as orders from '../services/order.service.js';

export const checkout = asyncHandler(async (req, res) => {
  const order = await orders.placeOrder({ ...req.body, source: 'web', userId: req.user.id });
  created(res, { order }, 'Order placed');
});

export const posSale = asyncHandler(async (req, res) => {
  const order = await orders.placeOrder({ ...req.body, source: 'pos', userId: req.body.client, cashierId: req.user.id });
  created(res, { order }, 'Sale completed');
});

export const myOrders = asyncHandler(async (req, res) => {
  const p = paginate(req.query);
  const [items, total] = await Promise.all([
    Order.find({ user: req.user.id }).sort(p.sort).skip(p.skip).limit(p.limit).lean(),
    Order.countDocuments({ user: req.user.id }),
  ]);
  ok(res, { items }, 'OK', pageMeta(total, p));
});

export const getOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email').lean();
  const isStaff = req.user.role !== 'customer';
  // Ownership check: customers can only see their own orders (404 so ids cannot be probed).
  if (!order || (!isStaff && String(order.user?._id) !== req.user.id)) throw ApiError.notFound('Order not found');
  ok(res, { order });
});

export const listOrders = asyncHandler(async (req, res) => {
  const p = paginate(req.query, { allowedSort: ['total', 'createdAt'] });
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.source) filter.source = req.query.source;
  if (req.query.q) filter.number = new RegExp('^' + req.query.q.replace(/[^A-Za-z0-9-]/g, ''), 'i');
  const [items, total] = await Promise.all([
    Order.find(filter).sort(p.sort).skip(p.skip).limit(p.limit).populate('user', 'name').lean(),
    Order.countDocuments(filter),
  ]);
  ok(res, { items }, 'OK', pageMeta(total, p));
});

export const updateStatus = asyncHandler(async (req, res) => {
  const order = await orders.setOrderStatus(req.params.id, req.body.status, req.user.id);
  ok(res, { order }, 'Order updated');
});

export const cancelMine = asyncHandler(async (req, res) => {
  const own = await Order.exists({ _id: req.params.id, user: req.user.id });
  if (!own) throw ApiError.notFound('Order not found');
  const order = await orders.setOrderStatus(req.params.id, 'cancelled', req.user.id);
  ok(res, { order }, 'Order cancelled');
});
