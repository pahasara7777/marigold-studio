import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import hpp from 'hpp';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import morgan from 'morgan';
import { env, isProd } from './config/env.js';
import routes from './routes/index.js';
import { apiLimiter, errorHandler, notFound, requestId, requestTimeout } from './middleware/index.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  if (isProd) app.set('trust proxy', 1);

  app.use(requestId);
  app.use(requestTimeout(30000));
  app.use(helmet());
  app.use(cors({ origin: [env.CLIENT_URL], credentials: true, methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'] }));
  app.use(compression());
  if (env.NODE_ENV !== 'test') {
    morgan.token('id', (req) => req.id);
    app.use(morgan(':id :method :url :status :response-time ms'));
  }
  app.use(express.json({ limit: '50kb' }));
  app.use(cookieParser());
  // NoSQL-injection defence: strip any key starting with "$" or containing "." from user input.
  app.use((req, _res, next) => {
    const strip = (o) => {
      if (!o || typeof o !== 'object') return;
      for (const k of Object.keys(o)) {
        if (k.startsWith('$') || k.includes('.')) delete o[k];
        else strip(o[k]);
      }
    };
    strip(req.body);
    strip(req.params);
    strip(req.query);
    next();
  });
  app.use(hpp());
  app.use('/api/v1', apiLimiter, routes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
