import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from '../utils/logger.js';

mongoose.set('strictQuery', true);

let closing = false;

export const dbState = () =>
  ['disconnected', 'connected', 'connecting', 'disconnecting'][mongoose.connection.readyState] ?? 'unknown';

/** Connect with exponential backoff. Resolves once connected, rejects after maxAttempts. */
export async function connectDB({ maxAttempts = 6, baseDelayMs = 500 } = {}) {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      await mongoose.connect(env.MONGODB_URI, {
        maxPoolSize: 20,
        minPoolSize: 2,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
      });
      logger.info('MongoDB connected');
      return mongoose.connection;
    } catch (err) {
      const delay = baseDelayMs * 2 ** (attempt - 1);
      logger.error(`MongoDB connection failed (attempt ${attempt}/${maxAttempts})`, { error: err.message });
      if (attempt === maxAttempts) throw err;
      await new Promise((r) => setTimeout(r, delay));
    }
  }
}

mongoose.connection.on('disconnected', () => {
  if (!closing) logger.warn('MongoDB disconnected; driver will try to reconnect');
});
mongoose.connection.on('reconnected', () => logger.info('MongoDB reconnected'));
mongoose.connection.on('error', (err) => logger.error('MongoDB error', { error: err.message }));

export async function disconnectDB() {
  closing = true;
  await mongoose.disconnect();
}
