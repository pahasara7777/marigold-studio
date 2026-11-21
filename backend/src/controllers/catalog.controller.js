import { ApiError } from '../utils/ApiError.js';
import { asyncHandler, created, escapeRegex, ok, pageMeta, paginate } from '../utils/http.js';
import { Product } from '../models/Product.js';
import { Service } from '../models/Salon.js';

const slugify = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const PUBLIC_FIELDS = '-cost';

export const listProducts = asyncHandler(async (req, res) => {
  const q = req.query;
  const p = paginate(q, { defaultSort: '-createdAt', allowedSort: ['price', 'createdAt', 'rating', 'name', 'stock'] });
  const staff = req.user && req.user.role !== 'customer';
  const filter = {};
  if (!(staff && q.all)) filter.isActive = true;
  if (q.category) filter.category = q.category;
  if (q.featured) filter.isFeatured = q.featured === 'true';
  if (q.minPrice != null || q.maxPrice != null) filter.price = { ...(q.minPrice != null && { $gte: q.minPrice }), ...(q.maxPrice != null && { $lte: q.maxPrice }) };
  if (q.q) filter.$or = [{ name: new RegExp(escapeRegex(q.q), 'i') }, { brand: new RegExp(escapeRegex(q.q), 'i') }];
  if (q.lowStock && staff) filter.$expr = { $lte: ['$stock', '$lowStockThreshold'] };

  const [items, total] = await Promise.all([
    Product.find(filter).select(staff ? '' : PUBLIC_FIELDS).sort(p.sort).skip(p.skip).limit(p.limit).lean(),
    Product.countDocuments(filter),
  ]);
  ok(res, { items }, 'OK', pageMeta(total, p));
});

export const getProduct = asyncHandler(async (req, res) => {
  const staff = req.user && req.user.role !== 'customer';
  const product = await Product.findOne({ $or: [{ slug: req.params.id }, ...(/^[a-f\d]{24}$/i.test(req.params.id) ? [{ _id: req.params.id }] : [])] })
    .select(staff ? '' : PUBLIC_FIELDS)
    .lean();
  if (!product || (!product.isActive && !staff)) throw ApiError.notFound('Product not found');
  ok(res, { product });
});

export const createProduct = asyncHandler(async (req, res) => {
  const base = slugify(req.body.name);
  let slug = base;
  for (let i = 2; await Product.exists({ slug }); i++) slug = `${base}-${i}`;
  const product = await Product.create({ ...req.body, slug });
  created(res, { product }, 'Product created');
});

export const updateProduct = asyncHandler(async (req, res) => {
  const { stock, ...rest } = req.body; // stock changes go through /inventory so they are audited
  const product = await Product.findByIdAndUpdate(req.params.id, rest, { new: true, runValidators: true });
  if (!product) throw ApiError.notFound('Product not found');
  ok(res, { product }, 'Product updated');
});

export const deleteProduct = asyncHandler(async (req, res) => {
  // Soft delete: orders keep referencing the product.
  const product = await Product.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
  if (!product) throw ApiError.notFound('Product not found');
  ok(res, {}, 'Product archived');
});

export const listServices = asyncHandler(async (req, res) => {
  const staff = req.user && req.user.role !== 'customer';
  const items = await Service.find(staff ? {} : { isActive: true }).sort({ category: 1, name: 1 }).lean();
  ok(res, { items });
});
export const createService = asyncHandler(async (req, res) => created(res, { service: await Service.create(req.body) }, 'Service created'));
export const updateService = asyncHandler(async (req, res) => {
  const service = await Service.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!service) throw ApiError.notFound('Service not found');
  ok(res, { service }, 'Service updated');
});
