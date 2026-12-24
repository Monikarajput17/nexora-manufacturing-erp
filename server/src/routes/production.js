import { Router } from 'express';
import { z } from 'zod';
import WorkOrder, { PRODUCTION_STAGES } from '../models/WorkOrder.js';
import Bom from '../models/Bom.js';
import InventoryItem from '../models/InventoryItem.js';
import StockMovement from '../models/StockMovement.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ApiError, asyncHandler } from '../utils/errors.js';
import { generateDocCode } from '../utils/codeGen.js';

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

async function computeMaterialPlan(wo) {
  const bom = await Bom.findOne({ productSku: wo.productSku.toUpperCase() });
  if (!bom) {
    return { hasBom: false, bomRevision: null, components: [], shortages: [] };
  }
  const skus = bom.components.map((c) => c.materialSku.toUpperCase());
  const invItems = await InventoryItem.find({ sku: { $in: skus } });
  const invMap = new Map(invItems.map((i) => [i.sku, i]));

  const components = bom.components.map((c) => {
    const sku = c.materialSku.toUpperCase();
    const inv = invMap.get(sku) || null;
    const requiredQty = Number((c.qtyPerUnit * wo.targetQty).toFixed(3));
    const availableQty = inv ? inv.qty : 0;
    const shortageQty = Number(Math.max(0, requiredQty - availableQty).toFixed(3));
    return {
      materialSku: sku,
      materialName: c.materialName,
      unit: c.unit,
      qtyPerUnit: c.qtyPerUnit,
      requiredQty,
      availableQty,
      shortageQty,
      itemId: inv ? inv._id : null,
      sufficient: Boolean(inv) && availableQty >= requiredQty,
    };
  });

  return {
    hasBom: true,
    bomRevision: bom.revision,
    components,
    shortages: components.filter((c) => !c.sufficient),
    invMap,
  };
}

router.get(
  '/work-orders',
  asyncHandler(async (_req, res) => {
    const workOrders = await WorkOrder.find().sort({ createdAt: -1 });
    res.json({ workOrders, stages: PRODUCTION_STAGES });
  }),
);

router.get(
  '/work-orders/:id/materials',
  asyncHandler(async (req, res) => {
    const wo = await WorkOrder.findById(req.params.id);
    if (!wo) throw new ApiError(404, 'WO_NOT_FOUND', 'Work order not found');
    const plan = await computeMaterialPlan(wo);
    res.json({
      woNumber: wo.woNumber,
      productSku: wo.productSku,
      targetQty: wo.targetQty,
      materialsPosted: wo.materialsPosted,
      finishedGoodsPosted: wo.finishedGoodsPosted,
      hasBom: plan.hasBom,
      bomRevision: plan.bomRevision,
      components: plan.components,
      shortages: plan.shortages,
    });
  }),
);

router.post(
  '/work-orders',
  requireRole('admin', 'plant_manager'),
  validate({ body: createWoSchema }),
  asyncHandler(async (req, res) => {
    const woNumber = generateDocCode('WO', 4);
    const workOrder = await WorkOrder.create({
      ...req.body,
      productSku: req.body.productSku.toUpperCase(),
      woNumber,
      stage: 'Planned',
      status: 'queued',
      completedQty: 0,
      materialsPosted: false,
      finishedGoodsPosted: false,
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
    const inventoryImpact = {
      hasBom: false,
      consumedCount: 0,
      finishedGoodsAdded: 0,
      finishedGoodsSku: null,
    };

    if (nextStage === 'Completed') {
      if (!wo.materialsPosted) {
        const plan = await computeMaterialPlan(wo);
        inventoryImpact.hasBom = plan.hasBom;
        if (plan.hasBom) {
          if (plan.shortages.length > 0) {
            const summary = plan.shortages
              .map((s) => `${s.materialSku} (need ${s.requiredQty}, have ${s.availableQty} ${s.unit})`)
              .join('; ');
            throw new ApiError(
              400,
              'INSUFFICIENT_MATERIALS',
              `Insufficient BOM stock to complete ${wo.woNumber}: ${summary}`,
              plan.shortages,
            );
          }

          for (const comp of plan.components) {
            const inv = plan.invMap.get(comp.materialSku);
            inv.qty = Number((inv.qty - comp.requiredQty).toFixed(3));
            await inv.save();
            await StockMovement.create({
              item: inv._id,
              itemSku: inv.sku,
              itemName: inv.name,
              refCode: wo.woNumber,
              movementType: 'OUT',
              qtyDelta: -comp.requiredQty,
              note: `Material consumed on completion of ${wo.woNumber} (${wo.productSku})`,
              actorName: req.user.name,
            });
            inventoryImpact.consumedCount += 1;
          }
          wo.materialsPosted = true;
        }
      }

      if (!wo.finishedGoodsPosted) {
        const fgItem = await InventoryItem.findOne({ sku: wo.productSku.toUpperCase() });
        if (fgItem) {
          fgItem.qty = Number((fgItem.qty + wo.targetQty).toFixed(3));
          await fgItem.save();
          await StockMovement.create({
            item: fgItem._id,
            itemSku: fgItem.sku,
            itemName: fgItem.name,
            refCode: wo.woNumber,
            movementType: 'IN',
            qtyDelta: wo.targetQty,
            note: `Finished goods received from completed ${wo.woNumber}`,
            actorName: req.user.name,
          });
          wo.finishedGoodsPosted = true;
          inventoryImpact.finishedGoodsAdded = wo.targetQty;
          inventoryImpact.finishedGoodsSku = fgItem.sku;
        }
      }

      wo.stage = nextStage;
      wo.status = 'completed';
      wo.completedQty = wo.targetQty;
    } else {
      wo.stage = nextStage;
      wo.status = 'active';
      const fraction = (idx + 1) / (PRODUCTION_STAGES.length - 1);
      wo.completedQty = Math.min(wo.targetQty, Math.round(wo.targetQty * fraction));
    }

    await wo.save();
    res.json({ workOrder: wo, inventoryImpact });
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
