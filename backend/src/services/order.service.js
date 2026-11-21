import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { Product } from '../models/Product.js';
import { Order } from '../models/Order.js';
import { StockMovement } from '../models/Salon.js';
import { User } from '../models/User.js';

const round = (n) => Math.round(n * 100) / 100;
const orderNumber = (prefix) => `${prefix}-${Date.now().toString(36).toUpperCase()}${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

/**
 * Shared checkout used by the storefront and the POS.
 * - Prices come from the database, never from the client.
 * - Stock is decremented with a conditional atomic update per line, so two
 *   simultaneous buyers can never oversell. If any line fails, the lines already
 *   reserved are restored (compensation; works on standalone MongoDB and Atlas).
 */
export async function placeOrder({ items, source, userId, cashierId, payment, address, note, discount = 0 }) {
  // Merge duplicate lines
  const merged = new Map();
  for (const l of items) merged.set(l.product, (merged.get(l.product) || 0) + l.qty);

  const products = await Product.find({ _id: { $in: [...merged.keys()] }, isActive: true }).lean();
  if (products.length !== merged.size) throw ApiError.badRequest('One or more products are unavailable', 'PRODUCT_UNAVAILABLE');

  const byId = new Map(products.map((p) => [String(p._id), p]));
  const lines = [...merged].map(([pid, qty]) => {
    const p = byId.get(pid);
    return { product: p._id, name: p.name, price: p.price, cost: p.cost || 0, qty };
  });

  const reserved = [];
  try {
    for (const l of lines) {
      const res = await Product.updateOne({ _id: l.product, stock: { $gte: l.qty } }, { $inc: { stock: -l.qty } });
      if (res.modifiedCount !== 1) throw ApiError.conflict(`Not enough stock for ${l.name}`, 'INSUFFICIENT_STOCK');
      reserved.push(l);
    }

    const subtotal = round(lines.reduce((s, l) => s + l.price * l.qty, 0));
    const disc = Math.min(round(discount), subtotal);
    const shipping = source === 'web' && subtotal - disc < env.FREE_SHIPPING_FROM ? env.SHIPPING_FEE : 0;
    const total = round(subtotal - disc + shipping);

    const order = await Order.create({
      number: orderNumber(source === 'pos' ? 'POS' : 'MS'),
      source,
      user: userId,
      cashier: cashierId,
      items: lines,
      subtotal,
      discount: disc,
      shipping,
      total,
      payment,
      address,
      note,
      status: source === 'pos' || payment === 'card' || payment === 'wallet' ? 'paid' : 'pending',
    });

    await StockMovement.insertMany(
      lines.map((l) => ({ product: l.product, delta: -l.qty, reason: 'sale', ref: order.number, by: cashierId || userId }))
    );
    if (userId) await User.updateOne({ _id: userId }, { $inc: { loyaltyPoints: Math.floor(total) } });
    return order;
  } catch (err) {
    // Compensate reserved stock so a failed order never leaks inventory.
    await Promise.all(reserved.map((l) => Product.updateOne({ _id: l.product }, { $inc: { stock: l.qty } })));
    throw err;
  }
}

/** Cancelling an unfinished order returns its stock exactly once. */
export async function setOrderStatus(orderId, status, by) {
  const order = await Order.findById(orderId);
  if (!order) throw ApiError.notFound('Order not found');
  if (order.status === status) return order;
  if (order.status === 'cancelled') throw ApiError.conflict('Cancelled orders cannot be changed', 'ORDER_CANCELLED');
  if (status === 'cancelled') {
    if (['shipped', 'delivered', 'completed'].includes(order.status)) throw ApiError.conflict('Order already shipped', 'ORDER_SHIPPED');
    // Claim the cancellation atomically so a double-click cannot restock twice.
    const claimed = await Order.findOneAndUpdate({ _id: order._id, status: { $ne: 'cancelled' } }, { status: 'cancelled' }, { new: true });
    if (!claimed) return Order.findById(orderId);
    await Promise.all(order.items.map((l) => Product.updateOne({ _id: l.product }, { $inc: { stock: l.qty } })));
    await StockMovement.insertMany(order.items.map((l) => ({ product: l.product, delta: l.qty, reason: 'return', ref: order.number, by })));
    return claimed;
  }
  order.status = status;
  await order.save();
  return order;
}
