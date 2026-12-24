import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';

import { config } from './config/env.js';
import { notFoundHandler, errorHandler } from './utils/errors.js';

import { createAuthRouter } from './routes/auth.js';
import { createSettingsRouter } from './routes/settings.js';
import dashboardRoutes from './routes/dashboard.js';
import inventoryRoutes from './routes/inventory.js';
import procurementRoutes from './routes/procurement.js';
import productionRoutes from './routes/production.js';
import bomRoutes from './routes/bom.js';
import qualityRoutes from './routes/quality.js';
import salesRoutes from './routes/sales.js';
import dispatchRoutes from './routes/dispatch.js';
import financeRoutes from './routes/finance.js';
import hrRoutes from './routes/hr.js';
import reportsRoutes from './routes/reports.js';

export function createApp(cfg = config) {
  const app = express();

  const allowedOrigins = cfg.clientOrigin
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(helmet());
  app.use(
    cors({
      origin: allowedOrigins.length <= 1 ? allowedOrigins[0] || false : allowedOrigins,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));

  if (!cfg.isTest) {
    app.use(morgan('short'));
  }

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: cfg.isTest ? 5000 : 600,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many API requests, please try again later.',
      },
    },
  });

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: cfg.isTest ? 500 : 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many authentication attempts, please try again later.',
      },
    },
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'nexora-manufacturing-erp',
      company: 'Nexora Industrial Works',
      location: 'Pune, India',
      environment: cfg.nodeEnv,
      demoLoginEnabled: cfg.enableDemoLogin && !cfg.isProd,
      integrations: {
        banking: 'not-implemented',
        payrollProcessing: 'estimate-only',
        biometricAttendance: 'not-implemented',
        gstPortal: 'simulated',
        ewayBill: 'simulated',
        shopFloorPlc: 'simulated',
      },
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api', apiLimiter);

  app.use('/api/settings', createSettingsRouter(cfg));
  app.use('/api/auth', authLimiter, createAuthRouter(cfg));
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/inventory', inventoryRoutes);
  app.use('/api/procurement', procurementRoutes);
  app.use('/api/production', productionRoutes);
  app.use('/api/bom', bomRoutes);
  app.use('/api/quality', qualityRoutes);
  app.use('/api/sales', salesRoutes);
  app.use('/api/dispatch', dispatchRoutes);
  app.use('/api/finance', financeRoutes);
  app.use('/api/hr', hrRoutes);
  app.use('/api/reports', reportsRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp();
