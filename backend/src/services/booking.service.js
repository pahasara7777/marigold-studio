import { ApiError } from '../utils/ApiError.js';
import { Booking, Service } from '../models/Salon.js';
import { User } from '../models/User.js';

/** True when [start,end) overlaps an active booking for the same stylist. */
export const hasConflict = (stylist, start, end, ignoreId) =>
  Booking.exists({
    stylist,
    status: { $nin: ['cancelled', 'no_show'] },
    start: { $lt: end },
    end: { $gt: start },
    ...(ignoreId ? { _id: { $ne: ignoreId } } : {}),
  });

export async function createBooking({ client, service, stylist, start, note }) {
  if (start.getTime() < Date.now() - 5 * 60 * 1000) throw ApiError.badRequest('Cannot book in the past', 'PAST_DATE');
  const [svc, sty, cli] = await Promise.all([
    Service.findOne({ _id: service, isActive: true }).lean(),
    User.findOne({ _id: stylist, isActive: true, role: { $in: ['stylist', 'manager', 'admin'] } }).lean(),
    User.findById(client).lean(),
  ]);
  if (!svc) throw ApiError.badRequest('Service unavailable', 'SERVICE_UNAVAILABLE');
  if (!sty) throw ApiError.badRequest('Stylist unavailable', 'STYLIST_UNAVAILABLE');
  if (!cli) throw ApiError.badRequest('Client not found', 'CLIENT_NOT_FOUND');

  const end = new Date(start.getTime() + svc.durationMin * 60000);
  if (await hasConflict(sty._id, start, end)) throw ApiError.conflict('That stylist is already booked at this time', 'SLOT_TAKEN');
  return Booking.create({ client: cli._id, service: svc._id, stylist: sty._id, start, end, price: svc.price, note });
}
