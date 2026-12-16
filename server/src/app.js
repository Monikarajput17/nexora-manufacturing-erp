import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';

import { config } from './config/env.js';
import { requireAuth } from './middleware/auth.js';
import { notFoundHandler, errorHandler } from './utils/errors.js';

import { createAuthRouter } from './routes/auth.js';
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

  app.use(helmet());
  app.use(cors({ origin: cfg.clientOrigin, credentials: true }));
  app.use(express.json({ limit: '1mb' }));

  if (!cfg.isTest) {
    app.use(morgan('short'));
  }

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
      service: 'nexora-manufacturing-erp-demo',
      company: 'Nexora Industrial Works',
      location: 'Pune, India',
      environment: cfg.nodeEnv,
      demoLoginEnabled: cfg.enableDemoLogin && !cfg.isProd,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/settings/system', requireAuth, (_req, res) => {
    res.json({
      company: {
        name: 'Nexora Industrial Works',
        location: 'Bhosari MIDC & Chakan Industrial Area, Pune, Maharashtra 411026',
        currency: 'INR',
        plants: [
          { code: 'PUNE-CHK-01', name: 'Chakan Precision Unit 1', focus: 'CNC Machining & Servo Valves', status: 'active' },
          { code: 'PUNE-BHS-01', name: 'Bhosari Fabrication Unit 2', focus: 'Actuators & Hydraulic Manifolds', status: 'active' },
        ],
      },
      security: {
        authMethod: 'JWT HS256 + bcryptjs',
        rbacEnforced: true,
        validationEngine: 'Zod schema validation',
        demoLoginEnabled: cfg.enableDemoLogin && !cfg.isProd,
      },
      simulatedConnectors: [
        { id: 'conn-gst', name: 'GST Portal Sync', status: 'simulated', note: 'Synthetic tax summary only' },
        { id: 'conn-eway', name: 'e-Way Bill Gateway', status: 'simulated', note: 'Generates SIM-EWB demo references' },
        { id: 'conn-plc', name: 'Shop-Floor PLC Telemetry', status: 'simulated', note: 'Synthetic machine OEE metrics' },
      ],
    });
  });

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
