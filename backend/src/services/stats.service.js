import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { Booking, Expense } from '../models/Salon.js';
import { User } from '../models/User.js';

const startOfDay = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d, n) => new Date(d.getTime() + n * 864e5);
const VALID = { status: { $ne: 'cancelled' } };

export async function dashboard() {
  const today = startOfDay();
  const week = addDays(today, -6);

  const [todaySales, daily, bookingsToday, lowStock, newClients, topProducts, upcoming] = await Promise.all([
    Order.aggregate([{ $match: { ...VALID, createdAt: { $gte: today } } }, { $group: { _id: null, total: { $sum: '$total' }, count: { $sum: 1 } } }]),
    Order.aggregate([
      { $match: { ...VALID, createdAt: { $gte: week } } },
      { $group: { _id: { d: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, s: '$source' }, total: { $sum: '$total' } } },
    ]),
    Booking.countDocuments({ start: { $gte: today, $lt: addDays(today, 1) }, status: { $nin: ['cancelled'] } }),
    Product.find({ isActive: true, $expr: { $lte: ['$stock', '$lowStockThreshold'] } }).select('name stock lowStockThreshold category').sort({ stock: 1 }).limit(8).lean(),
    User.countDocuments({ role: 'customer', createdAt: { $gte: week } }),
    Order.aggregate([
      { $match: { ...VALID, createdAt: { $gte: week } } },
      { $unwind: '$items' },
      { $group: { _id: '$items.name', qty: { $sum: '$items.qty' }, revenue: { $sum: { $multiply: ['$items.price', '$items.qty'] } } } },
      { $sort: { revenue: -1 } },
      { $limit: 5 },
    ]),
    Booking.find({ start: { $gte: new Date() }, status: 'booked' }).sort({ start: 1 }).limit(6).populate('client', 'name').populate('service', 'name').populate('stylist', 'name').lean(),
  ]);

  const series = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(week, i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const get = (s) => daily.find((x) => x._id.d === key && x._id.s === s)?.total || 0;
    return { date: key, web: get('web'), pos: get('pos') };
  });

  return {
    todayRevenue: todaySales[0]?.total || 0,
    todayOrders: todaySales[0]?.count || 0,
    bookingsToday,
    newClients,
    lowStock,
    topProducts,
    upcoming,
    series,
  };
}

export async function finance({ from, to }) {
  const range = { $gte: from, $lte: to };
  const [rev, cogs, exp, byCategory] = await Promise.all([
    Order.aggregate([{ $match: { ...VALID, createdAt: range } }, { $group: { _id: null, revenue: { $sum: '$total' }, orders: { $sum: 1 } } }]),
    Order.aggregate([{ $match: { ...VALID, createdAt: range } }, { $unwind: '$items' }, { $group: { _id: null, cost: { $sum: { $multiply: ['$items.cost', '$items.qty'] } } } }]),
    Expense.aggregate([{ $match: { date: range } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    Expense.aggregate([{ $match: { date: range } }, { $group: { _id: '$category', total: { $sum: '$amount' } } }, { $sort: { total: -1 } }]),
  ]);
  const bookingRev = await Booking.aggregate([{ $match: { status: 'completed', start: range } }, { $group: { _id: null, total: { $sum: '$price' } } }]);

  const salesRevenue = rev[0]?.revenue || 0;
  const serviceRevenue = bookingRev[0]?.total || 0;
  const expenses = exp[0]?.total || 0;
  const costOfGoods = cogs[0]?.cost || 0;
  const revenue = salesRevenue + serviceRevenue;
  return {
    revenue,
    salesRevenue,
    serviceRevenue,
    orders: rev[0]?.orders || 0,
    costOfGoods,
    expenses,
    profit: Math.round((revenue - costOfGoods - expenses) * 100) / 100,
    expensesByCategory: byCategory.map((c) => ({ category: c._id, total: c.total })),
  };
}
