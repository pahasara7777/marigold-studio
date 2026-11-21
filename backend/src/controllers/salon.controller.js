import { ApiError } from '../utils/ApiError.js';
import { asyncHandler, created, escapeRegex, ok, pageMeta, paginate } from '../utils/http.js';
import { Booking, Expense, StockMovement } from '../models/Salon.js';
import { Product } from '../models/Product.js';
import { User } from '../models/User.js';
import { createBooking, hasConflict } from '../services/booking.service.js';
import * as stats from '../services/stats.service.js';

const isStaff = (u) => u.role !== 'customer';

/* ---------- Bookings ---------- */
export const listBookings = asyncHandler(async (req, res) => {
  const q = req.query;
  const p = paginate(q, { defaultSort: 'start', allowedSort: ['start', 'createdAt'], maxLimit: 200 });
  const filter = {};
  if (!isStaff(req.user)) filter.client = req.user.id;
  if (q.stylist) filter.stylist = q.stylist;
  if (q.status) filter.status = q.status;
  if (q.from || q.to) filter.start = { ...(q.from && { $gte: q.from }), ...(q.to && { $lte: q.to }) };
  const [items, total] = await Promise.all([
    Booking.find(filter).sort(p.sort).skip(p.skip).limit(p.limit).populate('client', 'name phone').populate('service', 'name durationMin').populate('stylist', 'name title').lean(),
    Booking.countDocuments(filter),
  ]);
  ok(res, { items }, 'OK', pageMeta(total, p));
});

export const makeBooking = asyncHandler(async (req, res) => {
  const client = isStaff(req.user) ? req.body.client || req.user.id : req.user.id; // customers can only book for themselves
  const booking = await createBooking({ ...req.body, client });
  created(res, { booking }, 'Booking confirmed');
});

export const setBookingStatus = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw ApiError.notFound('Booking not found');
  const mine = String(booking.client) === req.user.id;
  if (!isStaff(req.user) && !(mine && req.body.status === 'cancelled')) throw ApiError.forbidden();
  booking.status = req.body.status;
  await booking.save();
  ok(res, { booking }, 'Booking updated');
});

export const rescheduleBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate('service');
  if (!booking) throw ApiError.notFound('Booking not found');
  const start = new Date(req.body.start);
  const end = new Date(start.getTime() + booking.service.durationMin * 60000);
  if (await hasConflict(booking.stylist, start, end, booking._id)) throw ApiError.conflict('That stylist is already booked at this time', 'SLOT_TAKEN');
  booking.start = start;
  booking.end = end;
  await booking.save();
  ok(res, { booking }, 'Booking rescheduled');
});

/* ---------- Clients & staff ---------- */
export const listClients = asyncHandler(async (req, res) => {
  const p = paginate(req.query, { allowedSort: ['name', 'createdAt', 'loyaltyPoints'] });
  const filter = { role: 'customer' };
  if (req.query.q) filter.$or = [{ name: new RegExp(escapeRegex(req.query.q), 'i') }, { email: new RegExp(escapeRegex(req.query.q), 'i') }];
  const [items, total] = await Promise.all([User.find(filter).sort(p.sort).skip(p.skip).limit(p.limit).lean(), User.countDocuments(filter)]);
  ok(res, { items: items.map(({ passwordHash, ...u }) => u) }, 'OK', pageMeta(total, p));
});

export const listStaff = asyncHandler(async (_req, res) => {
  const items = await User.find({ role: { $ne: 'customer' } }).sort({ name: 1 }).lean();
  ok(res, { items: items.map(({ passwordHash, ...u }) => u) });
});

export const createStaff = asyncHandler(async (req, res) => {
  const { password, ...rest } = req.body;
  if (await User.exists({ email: rest.email })) throw ApiError.conflict('Email already in use', 'EMAIL_TAKEN');
  const user = await User.create({ ...rest, passwordHash: await User.hashPassword(password) });
  created(res, { user }, 'Staff member added');
});

export const updateStaff = asyncHandler(async (req, res) => {
  if (req.params.id === req.user.id && (req.body.role || req.body.isActive === false)) throw ApiError.badRequest('You cannot change your own role or deactivate yourself', 'SELF_CHANGE');
  const user = await User.findOneAndUpdate({ _id: req.params.id, role: { $ne: 'customer' } }, req.body, { new: true, runValidators: true });
  if (!user) throw ApiError.notFound('Staff member not found');
  ok(res, { user }, 'Staff updated');
});

/* ---------- Inventory ---------- */
export const adjustStock = asyncHandler(async (req, res) => {
  const { product, delta, reason } = req.body;
  // Conditional update guarantees stock never goes below zero, even under concurrent adjustments.
  const filter = delta < 0 ? { _id: product, stock: { $gte: -delta } } : { _id: product };
  const updated = await Product.findOneAndUpdate(filter, { $inc: { stock: delta } }, { new: true });
  if (!updated) throw ApiError.conflict('Product not found or stock would go below zero', 'INSUFFICIENT_STOCK');
  await StockMovement.create({ product, delta, reason, by: req.user.id });
  ok(res, { product: updated }, 'Stock updated');
});

export const listMovements = asyncHandler(async (req, res) => {
  const p = paginate(req.query);
  const [items, total] = await Promise.all([
    StockMovement.find().sort(p.sort).skip(p.skip).limit(p.limit).populate('product', 'name').populate('by', 'name').lean(),
    StockMovement.countDocuments(),
  ]);
  ok(res, { items }, 'OK', pageMeta(total, p));
});

/* ---------- Finance & dashboard ---------- */
export const listExpenses = asyncHandler(async (req, res) => {
  const p = paginate(req.query, { defaultSort: '-date', allowedSort: ['date', 'amount'] });
  const [items, total] = await Promise.all([Expense.find().sort(p.sort).skip(p.skip).limit(p.limit).lean(), Expense.countDocuments()]);
  ok(res, { items }, 'OK', pageMeta(total, p));
});
export const addExpense = asyncHandler(async (req, res) => created(res, { expense: await Expense.create({ ...req.body, by: req.user.id }) }, 'Expense recorded'));
export const deleteExpense = asyncHandler(async (req, res) => {
  const e = await Expense.findByIdAndDelete(req.params.id);
  if (!e) throw ApiError.notFound('Expense not found');
  ok(res, {}, 'Expense deleted');
});

export const financeSummary = asyncHandler(async (req, res) => {
  const to = req.query.to ? new Date(req.query.to) : new Date();
  const from = req.query.from ? new Date(req.query.from) : new Date(to.getFullYear(), to.getMonth(), 1);
  if (Number.isNaN(+from) || Number.isNaN(+to)) throw ApiError.badRequest('Invalid dates', 'INVALID_DATE');
  ok(res, await stats.finance({ from, to }));
});

export const dashboard = asyncHandler(async (_req, res) => ok(res, await stats.dashboard()));

/** Public: only names/titles of bookable stylists (no emails or roles beyond what booking needs). */
export const listStylists = asyncHandler(async (_req, res) => {
  const items = await User.find({ isActive: true, role: { $in: ['stylist', 'manager'] } }).select('name title').sort({ name: 1 }).lean();
  ok(res, { items });
});
