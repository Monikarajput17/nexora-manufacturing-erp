import { Router } from 'express';
import { z } from 'zod';
import Bom from '../models/Bom.js';
import InventoryItem from '../models/InventoryItem.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ApiError, asyncHandler } from '../utils/errors.js';

const router = Router();
router.use(requireAuth);

const componentSchema = z.object({
  materialSku: z.string().trim().min(2).max(30),
  materialName: z.string().trim().min(2).max(120),
  category: z.enum(['Raw Material', 'Component', 'Fastener', 'Consumable']).default('Component'),
  qtyPerUnit: z.coerce.number().positive(),
  unit: z.string().trim().min(1).max(20),
  unitCost: z.coerce.number().min(0),
});

const bomBaseSchema = z.object({
  productSku: z.string().trim().min(3).max(30),
  productName: z.string().trim().min(3).max(120),
  revision: z.string().trim().min(1).max(24),
  laborProcessCost: z.coerce.number().min(0),
  components: z.array(componentSchema).min(1),
});

const createBomSchema = bomBaseSchema.extend({
  revision: bomBaseSchema.shape.revision.default('Rev 1.0'),
  laborProcessCost: bomBaseSchema.shape.laborProcessCost.default(0),
});

const updateBomSchema = bomBaseSchema.partial();

function computeBomUnitCost(components, laborProcessCost) {
  const materialTotal = components.reduce((sum, c) => sum + c.qtyPerUnit * c.unitCost, 0);
  return Math.round(materialTotal + laborProcessCost);
}

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const [boms, inventory] = await Promise.all([
      Bom.find().sort({ productSku: 1 }),
      InventoryItem.find(),
    ]);
    const stockBySku = new Map(inventory.map((i) => [i.sku, i]));

    const enriched = boms.map((bom) => {
      const obj = bom.toObject();
      let maxBuildableUnits = Infinity;
      obj.components = obj.components.map((comp) => {
        const stock = stockBySku.get(comp.materialSku.toUpperCase());
        const availableQty = stock ? stock.qty : 0;
        const buildable = comp.qtyPerUnit > 0 ? Math.floor(availableQty / comp.qtyPerUnit) : 0;
        if (buildable < maxBuildableUnits) maxBuildableUnits = buildable;
        return {
          ...comp,
          availableQty,
          inStock: availableQty >= comp.qtyPerUnit,
        };
      });
      return {
        ...obj,
        maxBuildableUnits: Number.isFinite(maxBuildableUnits) ? maxBuildableUnits : 0,
      };
    });

    res.json({ boms: enriched });
  }),
);

router.post(
  '/',
  requireRole('admin', 'plant_manager', 'inventory_manager'),
  validate({ body: createBomSchema }),
  asyncHandler(async (req, res) => {
    const totalUnitCost = computeBomUnitCost(req.body.components, req.body.laborProcessCost);
    const bom = await Bom.create({
      ...req.body,
      productSku: req.body.productSku.toUpperCase(),
      totalUnitCost,
    });
    res.status(201).json({ bom });
  }),
);

router.put(
  '/:id',
  requireRole('admin', 'plant_manager', 'inventory_manager'),
  validate({ body: updateBomSchema }),
  asyncHandler(async (req, res) => {
    const bom = await Bom.findById(req.params.id);
    if (!bom) throw new ApiError(404, 'BOM_NOT_FOUND', 'Bill of Materials not found');

    if (req.body.productName) bom.productName = req.body.productName;
    if (req.body.revision) bom.revision = req.body.revision;
    if (typeof req.body.laborProcessCost === 'number') bom.laborProcessCost = req.body.laborProcessCost;
    if (req.body.components) bom.components = req.body.components;

    bom.totalUnitCost = computeBomUnitCost(bom.components, bom.laborProcessCost);
    await bom.save();
    res.json({ bom });
  }),
);

export default router;
