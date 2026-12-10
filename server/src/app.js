import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import authRoutes from './routes/auth.routes.js';
import analysisRoutes from './routes/analysis.routes.js';
import chatRoutes from './routes/chat.routes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = env.clientOrigin.split(',').map((o) => o.trim()).filter(Boolean);
  if (process.env.VERCEL_URL) {
    allowedOrigins.push(`https://${process.env.VERCEL_URL}`);
  }

  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin) || origin.endsWith('.vercel.app')) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests. Please slow down.', code: 'RATE_LIMITED' },
  });

  app.use('/api', apiLimiter);

  app.get('/api/health', async (_req, res) => {
    let dbError = '';
    if (mongoose.connection.readyState !== 1) {
      try {
        await connectDB();
      } catch (err) {
        dbError = err.message;
      }
    }
    res.json({
      status: 'ok',
      service: 'gitlyze-api',
      dbConnected: mongoose.connection.readyState === 1,
      ...(dbError ? { dbError } : {}),
    });
  });

  app.use('/api', async (_req, res, next) => {
    if (mongoose.connection.readyState === 1) return next();
    try {
      await connectDB();
      return next();
    } catch (err) {
      return res.status(503).json({
        error: 'Database connection unavailable. Verify MONGODB_URI and Atlas Network Access (allow 0.0.0.0/0 for Vercel).',
        code: 'DB_UNAVAILABLE',
        details: err.message,
      });
    }
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/analysis', analysisRoutes);
  app.use('/api/chat', chatRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
