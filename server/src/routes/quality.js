import { Router } from 'express';
import { z } from 'zod';
import Inspection from '../models/Inspection.js';
import Capa from '../models/Capa.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ApiError, asyncHandler } from '../utils/errors.js';
import { generateDocCode } from '../utils/codeGen.js';

const router = Router();
router.use(requireAuth);

const createInspectionSchema = z.object({
  woNumber: z.string().trim().min(2).max(30),
  productName: z.string().trim().min(2).max(120),
  lotSize: z.coerce.number().int().min(1),
  sampleChecked: z.coerce.number().int().min(1),
  rejectedCount: z.coerce.number().int().min(0),
  defectSummary: z.string().trim().max(200).default('None'),
});

const createCapaSchema = z.object({
  title: z.string().trim().min(4).max(160),
  sourceRef: z.string().trim().max(60).default('Internal QA'),
  rootCause: z.string().trim().max(240).default('Pending root cause analysis'),
  ownerName: z.string().trim().min(2).max(80),
  severity: z.enum(['low', 'medium', 'high']).default('medium'),
  dueDate: z.coerce.date(),
});

const updateCapaStatusSchema = z.object({
  status: z.enum(['open', 'in-progress', 'closed']),
});

router.get(
  '/inspections',
  asyncHandler(async (_req, res) => {
    const inspections = await Inspection.find().sort({ createdAt: -1 });
    res.json({ inspections });
  }),
);

router.post(
  '/inspections',
  requireRole('admin', 'qa_lead', 'plant_manager'),
  validate({ body: createInspectionSchema }),
  asyncHandler(async (req, res) => {
    const { sampleChecked, rejectedCount } = req.body;
    if (rejectedCount > sampleChecked) {
      throw new ApiError(400, 'INVALID_INSPECTION', 'Rejected count cannot exceed sample checked');
    }
    const passedCount = sampleChecked - rejectedCount;
    const yieldPct = Number(((passedCount / sampleChecked) * 100).toFixed(1));
    const status = yieldPct < 95 ? 'flagged' : 'passed';

    const inspection = await Inspection.create({
      ...req.body,
      inspectionNo: generateDocCode('QC', 4),
      passedCount,
      yieldPct,
      inspectorName: req.user.name,
      status,
    });
    res.status(201).json({ inspection });
  }),
);

router.get(
  '/capa',
  asyncHandler(async (_req, res) => {
    const capaList = await Capa.find().sort({ createdAt: -1 });
    res.json({ capa: capaList });
  }),
);

router.post(
  '/capa',
  requireRole('admin', 'qa_lead', 'plant_manager'),
  validate({ body: createCapaSchema }),
  asyncHandler(async (req, res) => {
    const capa = await Capa.create({
      ...req.body,
      capaNo: generateDocCode('CAPA', 3),
      status: 'open',
    });
    res.status(201).json({ capa });
  }),
);

router.patch(
  '/capa/:id/status',
  requireRole('admin', 'qa_lead', 'plant_manager'),
  validate({ body: updateCapaStatusSchema }),
  asyncHandler(async (req, res) => {
    const capa = await Capa.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { returnDocument: 'after' },
    );
    if (!capa) throw new ApiError(404, 'CAPA_NOT_FOUND', 'CAPA record not found');
    res.json({ capa });
  }),
);

export default router;
