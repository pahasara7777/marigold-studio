import express from 'express';
import { connectDB } from './src/config/db.js';
import { createApp } from './src/app.js';

// Vercel entry point. The app is serverless, so connect to MongoDB lazily on the first
// request and reuse that connection while the function instance stays warm.
let ready;
const connect = () => (ready ??= connectDB({ maxAttempts: 2 }).catch((err) => { ready = undefined; throw err; }));

const app = express();
app.use(async (_req, _res, next) => { try { await connect(); next(); } catch (err) { next(err); } });
app.use(createApp());

export default app;
