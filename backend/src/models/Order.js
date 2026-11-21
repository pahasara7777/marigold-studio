import mongoose from 'mongoose';
import { ORDER_STATUS, PAYMENT_METHODS } from '../constants/index.js';

const itemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    cost: { type: Number, min: 0, default: 0 },
    qty: { type: Number, required: true, min: 1, max: 99 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    number: { type: String, required: true, unique: true },
    source: { type: String, enum: ['web', 'pos'], default: 'web', index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    cashier: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    items: { type: [itemSchema], validate: (v) => v.length >= 1 && v.length <= 50 },
    subtotal: { type: Number, required: true, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    shipping: { type: Number, default: 0, min: 0 },
    total: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ORDER_STATUS, default: 'pending', index: true },
    payment: { type: String, enum: PAYMENT_METHODS, required: true },
    address: { line1: String, city: String, postcode: String },
    note: { type: String, maxlength: 300 },
  },
  { timestamps: true }
);

orderSchema.index({ createdAt: -1 });
orderSchema.index({ user: 1, createdAt: -1 });

export const Order = mongoose.model('Order', orderSchema);
