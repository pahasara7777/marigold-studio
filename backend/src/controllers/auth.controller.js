import { env, isProd } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler, created, ok } from '../utils/http.js';
import * as auth from '../services/auth.service.js';
import { User } from '../models/User.js';
import { logger } from '../utils/logger.js';

const COOKIE = 'refresh_token';
const cookieOpts = {
  httpOnly: true,
  secure: isProd,
  sameSite: 'strict',
  path: '/api/v1/auth',
  maxAge: env.REFRESH_TTL_DAYS * 864e5,
};

const send = (res, { user, accessToken, refreshToken }, status = 200) => {
  res.cookie(COOKIE, refreshToken, cookieOpts);
  return ok(res, { user, accessToken }, 'Signed in', undefined, status);
};

// CSRF defence for cookie-authenticated endpoints: require a same-site Origin when one is sent.
const assertSameOrigin = (req) => {
  const origin = req.headers.origin;
  if (origin && origin !== env.CLIENT_URL) throw ApiError.forbidden('Origin not allowed', 'BAD_ORIGIN');
};

export const register = asyncHandler(async (req, res) => send(res, await auth.register(req.body, req.headers['user-agent']), 201));
export const login = asyncHandler(async (req, res) => send(res, await auth.login(req.body, req.headers['user-agent'])));

export const refresh = asyncHandler(async (req, res) => {
  assertSameOrigin(req);
  try {
    send(res, await auth.refresh(req.cookies[COOKIE], req.headers['user-agent']));
  } catch (e) {
    res.clearCookie(COOKIE, { ...cookieOpts, maxAge: undefined });
    throw e;
  }
});

export const logout = asyncHandler(async (req, res) => {
  assertSameOrigin(req);
  await auth.logout(req.cookies[COOKIE]);
  res.clearCookie(COOKIE, { ...cookieOpts, maxAge: undefined });
  ok(res, {}, 'Signed out');
});

export const me = asyncHandler(async (req, res) => ok(res, { user: req.user }));

export const forgot = asyncHandler(async (req, res) => {
  const token = await auth.forgotPassword(req.body.email);
  // Email delivery is an integration point; in development the link is logged so the flow can be exercised.
  if (token && !isProd) logger.info('Password reset link (dev only)', { link: `${env.CLIENT_URL}/reset-password?token=${token}` });
  ok(res, {}, 'If that email exists, a reset link has been sent');
});

export const reset = asyncHandler(async (req, res) => {
  await auth.resetPassword(req.body.token, req.body.password);
  ok(res, {}, 'Password updated. Please sign in.');
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(req.user.id, req.body, { new: true, runValidators: true });
  ok(res, { user }, 'Profile updated');
});

export const addAddress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (user.addresses.length >= 10) throw ApiError.badRequest('Address limit reached', 'LIMIT');
  if (req.body.isDefault || !user.addresses.length) user.addresses.forEach((a) => (a.isDefault = false));
  user.addresses.push({ ...req.body, isDefault: req.body.isDefault || !user.addresses.length });
  await user.save();
  created(res, { user }, 'Address added');
});

export const removeAddress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  user.addresses.pull(req.params.id);
  await user.save();
  ok(res, { user }, 'Address removed');
});

export const toggleWishlist = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  const has = user.wishlist.some((p) => String(p) === req.params.id);
  if (has) user.wishlist.pull(req.params.id);
  else if (user.wishlist.length < 200) user.wishlist.push(req.params.id);
  await user.save();
  ok(res, { wishlist: user.wishlist }, has ? 'Removed from wishlist' : 'Added to wishlist');
});
