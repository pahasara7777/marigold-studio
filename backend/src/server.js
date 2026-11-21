import http from 'node:http';
import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { createApp } from './app.js';
import { logger } from './utils/logger.js';
import { Session } from './models/Session.js';
import { Product } from './models/Product.js';
import { User } from './models/User.js';
import { Order } from './models/Order.js';
import { Booking, Service, StockMovement, Expense } from './models/Salon.js';

async function main() {
  await connectDB();
  // Index management: create missing indexes only (never drops anything).
  await Promise.all([Session, Product, User, Order, Booking, Service, StockMovement, Expense].map((m) => m.createIndexes()));

  const server = http.createServer(createApp());
  server.keepAliveTimeout = 65000;
  server.listen(env.PORT, () => logger.info(`API listening on :${env.PORT}`, { env: env.NODE_ENV }));

  let shuttingDown = false;
  const shutdown = async (signal, code = 0) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info(`${signal} received, shutting down gracefully`);
    const force = setTimeout(() => process.exit(1), 10000);
    force.unref();
    server.close(async () => {
      await disconnectDB().catch(() => {});
      process.exit(code);
    });
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
  // After an unrecoverable error the process state is unknown: log, drain, exit; the supervisor (pm2/docker) restarts it.
  process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled rejection', { error: String(reason?.stack || reason) });
    shutdown('unhandledRejection', 1);
  });
  process.on('uncaughtException', (err) => {
    logger.error('Uncaught exception', { error: err.stack });
    shutdown('uncaughtException', 1);
  });
}

main().catch((err) => {
  logger.error('Failed to start', { error: err.message });
  process.exit(1);
});
