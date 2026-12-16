import { Router } from 'express';
import { z } from 'zod';
import WorkOrder, { PRODUCTION_STAGES } from '../models/WorkOrder.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ApiError, asyncHandler } from '../utils/errors.js';

const router = Router();
router.use(requireAuth);

const createWoSchema = z.object({
  productSku: z.string().trim().min(3).max(30),
  productName: z.string().trim().min(3).max(120),
  targetQty: z.coerce.number().int().min(1).max(100000),
  lineName: z.string().trim().min(2).max(80),
  priority: z.enum(['normal', 'high', 'urgent']).default('normal'),
  dueDate: z.coerce.date(),
});

router.get(
  '/work-orders',
  asyncHandler(async (_req, res) => {
    const workOrders = await WorkOrder.find().sort({ createdAt: -1 });
    res.json({ workOrders, stages: PRODUCTION_STAGES });
  }),
);

router.post(
  '/work-orders',
  requireRole('admin', 'plant_manager'),
  validate({ body: createWoSchema }),
  asyncHandler(async (req, res) => {
    const woNumber = `WO-${Math.floor(7300 + Math.random() * 2600)}`;
    const workOrder = await WorkOrder.create({
      ...req.body,
      productSku: req.body.productSku.toUpperCase(),
      woNumber,
      stage: 'Planned',
      status: 'queued',
      completedQty: 0,
    });
    res.status(201).json({ workOrder });
  }),
);

router.post(
  '/work-orders/:id/advance',
  requireRole('admin', 'plant_manager', 'qa_lead'),
  asyncHandler(async (req, res) => {
    const wo = await WorkOrder.findById(req.params.id);
    if (!wo) throw new ApiError(404, 'WO_NOT_FOUND', 'Work order not found');

    const idx = PRODUCTION_STAGES.indexOf(wo.stage);
    if (idx === PRODUCTION_STAGES.length - 1) {
      throw new ApiError(400, 'ALREADY_COMPLETED', `${wo.woNumber} is already completed`);
    }

    const nextStage = PRODUCTION_STAGES[idx + 1];
    wo.stage = nextStage;
    if (nextStage === 'Completed') {
      wo.status = 'completed';
      wo.completedQty = wo.targetQty;
    } else {
      wo.status = 'active';
      const fraction = (idx + 1) / (PRODUCTION_STAGES.length - 1);
      wo.completedQty = Math.min(wo.targetQty, Math.round(wo.targetQty * fraction));
    }

    await wo.save();
    res.json({ workOrder: wo });
  }),
);

router.patch(
  '/work-orders/:id/hold',
  requireRole('admin', 'plant_manager'),
  asyncHandler(async (req, res) => {
    const wo = await WorkOrder.findById(req.params.id);
    if (!wo) throw new ApiError(404, 'WO_NOT_FOUND', 'Work order not found');
    if (wo.status === 'completed') {
      throw new ApiError(400, 'ALREADY_COMPLETED', 'Completed work order cannot be placed on hold');
    }
    wo.status = wo.status === 'hold' ? 'active' : 'hold';
    await wo.save();
    res.json({ workOrder: wo });
  }),
);

export default router;
