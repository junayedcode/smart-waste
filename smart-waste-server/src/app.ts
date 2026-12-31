import express, { type RequestHandler } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import { toNodeHandler } from 'better-auth/node';
import { getAuth } from './config/auth';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middlewares/error';
import { sendSuccess } from './utils/apiResponse';
import authRoutes from './routes/auth';
import publicRoutes from './routes/public';
import categoryRoutes from './routes/categories';
import areaRoutes from './routes/areas';
import operatorRoutes from './routes/operators';
import requestRoutes from './routes/requests';
import paymentRoutes from './routes/payments';
import miscRoutes from './routes/misc';
import recyclingCenterRoutes from './routes/recyclingCenters';

export function createApp(authHandler?: RequestHandler) {
  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = new Set([
    env.clientUrl,
    env.apiUrl,
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost:5000',
    'http://127.0.0.1:5000',
  ]);

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin)) return callback(null, true);
        return callback(new Error('Origin not allowed by CORS'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'x-client-only', 'Cookie'],
    })
  );

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use('/api/auth', authLimiter);

  // Better Auth owns /api/auth/* and reads the raw request stream.
  app.use('/api/auth', authHandler ?? toNodeHandler(getAuth()));

  app.use(helmet());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  app.get('/api/health', (_req, res) =>
    sendSuccess(res, { status: 'ok', service: 'smart-waste-api', timestamp: new Date().toISOString() })
  );

  app.use('/api', authRoutes);
  app.use('/api/public', publicRoutes);
  app.use('/api/categories', categoryRoutes);
  app.use('/api/areas', areaRoutes);
  app.use('/api/operators', operatorRoutes);
  app.use('/api/recycling-centers', recyclingCenterRoutes);
  app.use('/api/requests', requestRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api', miscRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
