import { ApiError } from './ApiError.js';

/** Wrap async handlers so rejections reach the error middleware. */
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export const ok = (res, data = {}, message = 'Operation completed successfully', meta, status = 200) =>
  res.status(status).json({ success: true, message, data, ...(meta ? { meta } : {}) });

export const created = (res, data, message = 'Created successfully') => ok(res, data, message, undefined, 201);

/** Parse ?page, ?limit, ?sort into safe values. */
export function paginate(query, { maxLimit = 100, defaultSort = '-createdAt', allowedSort = [] } = {}) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || 20));
  let sort = defaultSort;
  if (query.sort && typeof query.sort === 'string') {
    const field = query.sort.replace(/^-/, '');
    if (allowedSort.includes(field)) sort = query.sort;
  }
  return { page, limit, skip: (page - 1) * limit, sort };
}

export const pageMeta = (total, { page, limit }) => ({
  total,
  page,
  limit,
  pages: Math.max(1, Math.ceil(total / limit)),
});

/** Escape user input before using it in a RegExp (prevents ReDoS / regex injection). */
export const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function assertObjectId(id, name = 'id') {
  if (!/^[a-f\d]{24}$/i.test(String(id))) throw ApiError.badRequest(`Invalid ${name}`, 'INVALID_ID');
}
