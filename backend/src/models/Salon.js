import mongoose from 'mongoose';
import { BOOKING_STATUS, EXPENSE_CATEGORIES, SERVICE_CATEGORIES } from '../constants/index.js';

const { Schema } = mongoose;

const serviceSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100, unique: true },
    category: { type: String, enum: SERVICE_CATEGORIES, required: true },
    durationMin: { type: Number, required: true, min: 5, max: 600 },
    price: { type: Number, required: true, min: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const bookingSchema = new Schema(
  {
    client: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    service: { type: Schema.Types.ObjectId, ref: 'Service', required: true },
    stylist: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    start: { type: Date, required: true },
    end: { type: Date, required: true },
    price: { type: Number, required: true, min: 0 },
    status: { type: String, enum: BOOKING_STATUS, default: 'booked', index: true },
    note: { type: String, maxlength: 300 },
  },
  { timestamps: true }
);
bookingSchema.index({ stylist: 1, start: 1, end: 1 });
bookingSchema.index({ start: 1 });

const stockMovementSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    delta: { type: Number, required: true },
    reason: { type: String, enum: ['restock', 'sale', 'adjustment', 'damage', 'return'], required: true },
    ref: { type: String, maxlength: 60 },
    by: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);
stockMovementSchema.index({ createdAt: -1 });

const expenseSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, enum: EXPENSE_CATEGORIES, default: 'Other' },
    amount: { type: Number, required: true, min: 0 },
    date: { type: Date, default: Date.now, index: true },
    by: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export const Service = mongoose.model('Service', serviceSchema);
export const Booking = mongoose.model('Booking', bookingSchema);
export const StockMovement = mongoose.model('StockMovement', stockMovementSchema);
export const Expense = mongoose.model('Expense', expenseSchema);
