import mongoose from 'mongoose';
import { PRODUCT_CATEGORIES } from '../constants/index.js';

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    sku: { type: String, trim: true, uppercase: true, maxlength: 40, unique: true, sparse: true },
    category: { type: String, enum: PRODUCT_CATEGORIES, required: true },
    brand: { type: String, trim: true, maxlength: 60 },
    description: { type: String, trim: true, maxlength: 2000 },
    price: { type: Number, required: true, min: 0 },
    compareAtPrice: { type: Number, min: 0 },
    cost: { type: Number, min: 0, default: 0 },
    stock: { type: Number, required: true, min: 0, default: 0 },
    lowStockThreshold: { type: Number, min: 0, default: 5 },
    tone: { type: String, trim: true, maxlength: 9 },
    image: { type: String, trim: true, maxlength: 300 },
    rating: { type: Number, min: 0, max: 5, default: 0 },
    isActive: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
  },
  { timestamps: true }
);

productSchema.index({ category: 1, isActive: 1, price: 1 });
productSchema.index({ name: 'text', brand: 'text', description: 'text' });

export const Product = mongoose.model('Product', productSchema);
