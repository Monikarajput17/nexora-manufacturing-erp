import { Router } from 'express';
import { z } from 'zod';
import SystemConfig from '../models/SystemConfig.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/errors.js';

export const DEFAULT_COMPANY_CONFIG = {
  companyName: 'Nexora Industrial Works',
  location: 'Bhosari MIDC & Chakan Industrial Area, Pune, Maharashtra 411026',
  currency: 'INR',
  plants: [
    {
      code: 'PUNE-CHK-01',
      name: 'Chakan Precision Unit 1',
      focus: 'CNC Machining & Servo Valves',
      status: 'active',
    },
    {
      code: 'PUNE-BHS-01',
      name: 'Bhosari Fabrication Unit 2',
      focus: 'Actuators & Hydraulic Manifolds',
      status: 'active',
    },
  ],
};

const plantInputSchema = z.object({
  code: z.string().trim().min(2).max(24),
  name: z.string().trim().min(2).max(100),
  focus: z.string().trim().min(2).max(140),
  status: z.enum(['active', 'maintenance']).default('active'),
});

const updateSystemSchema = z.object({
  name: z.string().trim().min(2).max(140),
  location: z.string().trim().min(2).max(240),
  plants: z.array(plantInputSchema).min(1).max(12),
});

function buildSettingsPayload(doc, cfg) {
  const companyName = doc?.companyName || DEFAULT_COMPANY_CONFIG.companyName;
  const location = doc?.location || DEFAULT_COMPANY_CONFIG.location;
  const currency = doc?.currency || DEFAULT_COMPANY_CONFIG.currency;
  const plants = doc?.plants?.length ? doc.plants : DEFAULT_COMPANY_CONFIG.plants;

  return {
    company: {
      name: companyName,
      location,
      currency,
      plants,
    },
    security: {
      authMethod: 'JWT HS256 + bcryptjs',
      rbacEnforced: true,
      validationEngine: 'Zod schema validation',
      demoLoginEnabled: cfg.enableDemoLogin && !cfg.isProd,
    },
    simulatedConnectors: [
      { id: 'conn-gst', name: 'GST Portal Sync', status: 'simulated', note: 'Illustrative 18% GST summary only; no GSTN filing API' },
      { id: 'conn-eway', name: 'e-Way Bill Gateway', status: 'simulated', note: 'Generates local SIM-EWB demo references only' },
      { id: 'conn-plc', name: 'Shop-Floor PLC Telemetry', status: 'simulated', note: 'Static synthetic machine OEE metrics; no hardware integration' },
      { id: 'conn-bank', name: 'Bank & Payment APIs', status: 'not-implemented', note: 'Manual internal invoice settlement records only' },
      { id: 'conn-payroll', name: 'Payroll & Biometric Sync', status: 'not-implemented', note: 'Manual attendance + flat 12% CTC estimate summary only' },
    ],
  };
}

export function createSettingsRouter(cfg) {
  const router = Router();

  router.get(
    '/system',
    requireAuth,
    asyncHandler(async (_req, res) => {
      const doc = await SystemConfig.findOne({ key: 'default' }).lean();
      res.json(buildSettingsPayload(doc, cfg));
    }),
  );

  router.put(
    '/system',
    requireAuth,
    requireRole('admin'),
    validate({ body: updateSystemSchema }),
    asyncHandler(async (req, res) => {
      const doc = await SystemConfig.findOneAndUpdate(
        { key: 'default' },
        {
          key: 'default',
          companyName: req.body.name,
          location: req.body.location,
          currency: 'INR',
          plants: req.body.plants,
        },
        { upsert: true, returnDocument: 'after', runValidators: true },
      ).lean();

      res.json(buildSettingsPayload(doc, cfg));
    }),
  );

  return router;
}
