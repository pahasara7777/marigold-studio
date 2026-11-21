import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { ZodError } from 'zod';
import { env, isProd } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { logger } from '../utils/logger.js';
import { PERMISSIONS } from '../constants/index.js';
import { User } from '../models/User.js';
import { asyncHandler } from '../utils/http.js';

export const requestId = (req, res, next) => {
  req.id = req.headers['x-request-id']?.toString().slice(0, 64) || crypto.randomUUID();
  res.setHeader('X-Request-Id', req.id);
  next();
};

export const requestTimeout = (ms = 30000) => (req, res, next) => {
  res.setTimeout(ms, () => {
    if (!res.headersSent) res.status(503).json({ success: false, message: 'Request timed out', errorCode: 'TIMEOUT' });
  });
  next();
};

const limiterBase = { standardHeaders: true, legacyHeaders: false, skip: () => env.NODE_ENV === 'test' };
const limitMsg = { success: false, message: 'Too many requests, please try again later', errorCode: 'RATE_LIMITED' };

export const apiLimiter = rateLimit({ ...limiterBase, windowMs: 15 * 60 * 1000, limit: 600, message: limitMsg });
export const authLimiter = rateLimit({ ...limiterBase, windowMs: 15 * 60 * 1000, limit: 20, message: limitMsg });

/** Verifies the Bearer access token and loads a fresh user (so deactivation takes effect immediately). */
export const authenticate = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) throw ApiError.unauthorized();
  let payload;
  try {
    payload = jwt.verify(header.slice(7), env.JWT_ACCESS_SECRET, { algorithms: ['HS256'] });
  } catch (e) {
    throw ApiError.unauthorized(e.name === 'TokenExpiredError' ? 'Token expired' : 'Invalid token', 'TOKEN_INVALID');
  }
  const user = await User.findById(payload.sub);
  if (!user || !user.isActive) throw ApiError.unauthorized('Account unavailable', 'ACCOUNT_UNAVAILABLE');
  req.user = user;
  next();
});

/** Attaches req.user when a valid token is present; anonymous requests continue. */
export const optionalAuth = (req, res, next) => {
  if (!req.headers.authorization) return next();
  return authenticate(req, res, next);
};

export const authorize =(permission) => (req, _res, next) => {
  const allowed = PERMISSIONS[permission];
  if (!allowed) return next(new Error(`Unknown permission ${permission}`));
  if (!req.user || !allowed.includes(req.user.role)) return next(ApiError.forbidden());
  next();
};

export const requireRole = (...roles) => (req, _res, next) =>
  req.user && roles.includes(req.user.role) ? next() : next(ApiError.forbidden());

/** Validate body/query/params with zod; replaces them with parsed (stripped, coerced) values. */
export const validate = (schemas) => (req, _res, next) => {
  try {
    for (const key of ['params', 'query', 'body']) {
      if (schemas[key]) {
        const parsed = schemas[key].parse(req[key]);
        if (key === 'query') Object.defineProperty(req, 'query', { value: parsed, writable: true });
        else req[key] = parsed;
      }
    }
    next();
  } catch (err) {
    next(err);
  }
};

export const notFound = (req, _res, next) => next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} not found`, 'ROUTE_NOT_FOUND'));

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, _next) => {
  let status = err.status || 500;
  let message = err.isOperational ? err.message : 'Something went wrong';
  let errorCode = err.errorCode || 'INTERNAL_ERROR';
  let details = err.details;

  if (err instanceof ZodError) {
    status = 400;
    errorCode = 'VALIDATION_ERROR';
    message = 'Validation failed';
    details = err.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
  } else if (err.name === 'ValidationError' && err.errors) {
    status = 400;
    errorCode = 'VALIDATION_ERROR';
    message = 'Validation failed';
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err.code === 11000) {
    status = 409;
    errorCode = 'DUPLICATE';
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    message = `A record with this ${field} already exists`;
  } else if (err.name === 'CastError') {
    status = 400;
    errorCode = 'INVALID_ID';
    message = 'Invalid identifier';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    errorCode = 'INVALID_JSON';
    message = 'Malformed JSON body';
  } else if (err.type === 'entity.too.large') {
    status = 413;
    errorCode = 'PAYLOAD_TOO_LARGE';
    message = 'Request body too large';
  }

  if (status >= 500) logger.error('Unhandled error', { requestId: req.id, path: req.originalUrl, error: err.message, stack: isProd ? undefined : err.stack });

  res.status(status).json({ success: false, message, errorCode, ...(details ? { details } : {}), requestId: req.id });
};
