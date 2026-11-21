import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { User } from '../models/User.js';
import { Session } from '../models/Session.js';

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

export const signAccess = (user) =>
  jwt.sign({ sub: user.id, role: user.role }, env.JWT_ACCESS_SECRET, { expiresIn: env.ACCESS_TTL, algorithm: 'HS256' });

async function issueRefresh(user, family, userAgent) {
  const token = jwt.sign({ sub: user.id, fam: family, jti: crypto.randomUUID() }, env.JWT_REFRESH_SECRET, {
    expiresIn: `${env.REFRESH_TTL_DAYS}d`,
    algorithm: 'HS256',
  });
  await Session.create({
    user: user.id,
    family,
    tokenHash: sha256(token),
    userAgent: userAgent?.slice(0, 200),
    expiresAt: new Date(Date.now() + env.REFRESH_TTL_DAYS * 864e5),
  });
  return token;
}

async function startSession(user, userAgent, family = crypto.randomUUID()) {
  return { user, accessToken: signAccess(user), refreshToken: await issueRefresh(user, family, userAgent) };
}

export async function register({ name, email, password, phone }, userAgent) {
  if (await User.exists({ email })) throw ApiError.conflict('An account with this email already exists', 'EMAIL_TAKEN');
  const user = await User.create({ name, email, phone, passwordHash: await User.hashPassword(password), role: 'customer' });
  return startSession(user, userAgent);
}

export async function login({ email, password }, userAgent) {
  const user = await User.findOne({ email }).select('+passwordHash');
  const valid = await (user ? user.verifyPassword(password) : User.hashPassword(password).then(() => false));
  if (!user || !valid) throw ApiError.unauthorized('Incorrect email or password', 'INVALID_CREDENTIALS');
  if (!user.isActive) throw ApiError.forbidden('This account has been deactivated', 'ACCOUNT_DISABLED');
  return startSession(user, userAgent);
}

/** Rotates the refresh token. Re-use of an already-rotated token revokes the whole family. */
export async function refresh(token, userAgent) {
  if (!token) throw ApiError.unauthorized('No refresh token', 'NO_REFRESH');
  let payload;
  try {
    payload = jwt.verify(token, env.JWT_REFRESH_SECRET, { algorithms: ['HS256'] });
  } catch {
    throw ApiError.unauthorized('Invalid refresh token', 'REFRESH_INVALID');
  }
  const session = await Session.findOne({ tokenHash: sha256(token) });
  if (!session) throw ApiError.unauthorized('Invalid refresh token', 'REFRESH_INVALID');
  if (session.revoked) {
    await Session.updateMany({ family: session.family }, { revoked: true });
    throw ApiError.unauthorized('Session revoked', 'REFRESH_REUSED');
  }
  const user = await User.findById(payload.sub);
  if (!user || !user.isActive) throw ApiError.unauthorized('Account unavailable', 'ACCOUNT_UNAVAILABLE');
  // Atomic: only one concurrent request can flip revoked from false -> true.
  const flipped = await Session.findOneAndUpdate({ _id: session._id, revoked: false }, { revoked: true });
  if (!flipped) throw ApiError.unauthorized('Session revoked', 'REFRESH_REUSED');
  return startSession(user, userAgent, session.family);
}

export async function logout(token) {
  if (!token) return;
  const session = await Session.findOne({ tokenHash: sha256(token) });
  if (session) await Session.updateMany({ family: session.family }, { revoked: true });
}

export const logoutEverywhere = (userId) => Session.updateMany({ user: userId }, { revoked: true });

/** Returns the raw token so the caller can deliver it (email integration point). Never reveals whether the email exists. */
export async function forgotPassword(email) {
  const user = await User.findOne({ email });
  if (!user || !user.isActive) return null;
  const raw = crypto.randomBytes(32).toString('hex');
  user.resetTokenHash = sha256(raw);
  user.resetExpires = new Date(Date.now() + 30 * 60 * 1000);
  await user.save();
  return raw;
}

export async function resetPassword(token, password) {
  const user = await User.findOne({ resetTokenHash: sha256(token), resetExpires: { $gt: new Date() } }).select('+resetTokenHash +resetExpires');
  if (!user) throw ApiError.badRequest('Reset link is invalid or has expired', 'RESET_INVALID');
  user.passwordHash = await User.hashPassword(password);
  user.resetTokenHash = undefined;
  user.resetExpires = undefined;
  await user.save();
  await logoutEverywhere(user.id);
}
