import { Router } from 'express';
import { z } from 'zod';
import InventoryItem from '../models/InventoryItem.js';
import StockMovement from '../models/StockMovement.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ApiError, asyncHandler } from '../utils/errors.js';

const router = Router();
router.use(requireAuth);

const listQuerySchema = z.object({
  itemType: z.enum(['raw', 'component', 'finished', 'consumable']).optional(),
  warehouseCode: z.enum(['WH-CHK-01', 'WH-BHS-01', 'WH-FG-01', 'WH-QA-01']).optional(),
  search: z.string().trim().max(80).optional(),
});

const createItemSchema = z.object({
  sku: z.string().trim().min(3).max(30),
  name: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(60),
  itemType: z.enum(['raw', 'component', 'finished', 'consumable']),
  qty: z.coerce.number().min(0),
  unit: z.string().trim().min(1).max(20),
  reorderLevel: z.coerce.number().min(0),
  unitCost: z.coerce.number().min(0),
  warehouseCode: z.enum(['WH-CHK-01', 'WH-BHS-01', 'WH-FG-01', 'WH-QA-01']),
  locationBin: z.string().trim().max(30).default('A-01'),
});

const updateItemSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  category: z.string().trim().min(2).max(60).optional(),
  itemType: z.enum(['raw', 'component', 'finished', 'consumable']).optional(),
  unit: z.string().trim().min(1).max(20).optional(),
  reorderLevel: z.coerce.number().min(0).optional(),
  unitCost: z.coerce.number().min(0).optional(),
  warehouseCode: z.enum(['WH-CHK-01', 'WH-BHS-01', 'WH-FG-01', 'WH-QA-01']).optional(),
  locationBin: z.string().trim().max(30).optional(),
});

const adjustStockSchema = z.object({
  movementType: z.enum(['IN', 'OUT', 'ADJ']),
  qty: z.coerce.number().refine((v) => v !== 0, 'Adjustment quantity cannot be zero'),
  refCode: z.string().trim().min(2).max(40),
  note: z.string().trim().max(200).default('Manual stock adjustment'),
});

router.get(
  '/',
  validate({ query: listQuerySchema }),
  asyncHandler(async (req, res) => {
    const filter = {};
    if (req.query.itemType) filter.itemType = req.query.itemType;
    if (req.query.warehouseCode) filter.warehouseCode = req.query.warehouseCode;
    if (req.query.search) {
      const rx = new RegExp(req.query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ sku: rx }, { name: rx }, { category: rx }];
    }
    const items = await InventoryItem.find(filter).sort({ sku: 1 });
    res.json({ items });
  }),
);

router.post(
  '/',
  requireRole('admin', 'inventory_manager', 'plant_manager'),
  validate({ body: createItemSchema }),
  asyncHandler(async (req, res) => {
    const item = await InventoryItem.create({
      ...req.body,
      sku: req.body.sku.toUpperCase(),
    });
    if (item.qty > 0) {
      await StockMovement.create({
        item: item._id,
        itemSku: item.sku,
        itemName: item.name,
        refCode: 'INIT-ENTRY',
        movementType: 'IN',
        qtyDelta: item.qty,
        note: 'Initial item registration',
        actorName: req.user.name,
      });
    }
    res.status(201).json({ item });
  }),
);

router.patch(
  '/:id',
  requireRole('admin', 'inventory_manager', 'plant_manager'),
  validate({ body: updateItemSchema }),
  asyncHandler(async (req, res) => {
    const item = await InventoryItem.findByIdAndUpdate(req.params.id, req.body, {
      returnDocument: 'after',
      runValidators: true,
    });
    if (!item) {
      throw new ApiError(404, 'ITEM_NOT_FOUND', 'Inventory item not found');
    }
    res.json({ item });
  }),
);

router.post(
  '/:id/adjust',
  requireRole('admin', 'inventory_manager', 'plant_manager'),
  validate({ body: adjustStockSchema }),
  asyncHandler(async (req, res) => {
    const item = await InventoryItem.findById(req.params.id);
    if (!item) {
      throw new ApiError(404, 'ITEM_NOT_FOUND', 'Inventory item not found');
    }

    const { movementType, qty, refCode, note } = req.body;
    const delta = movementType === 'OUT' ? -Math.abs(qty) : movementType === 'IN' ? Math.abs(qty) : qty;
    if (item.qty + delta < 0) {
      throw new ApiError(
        400,
        'INSUFFICIENT_STOCK',
        `Cannot reduce ${item.sku} below 0 (available: ${item.qty} ${item.unit})`,
      );
    }

    item.qty = Number((item.qty + delta).toFixed(3));
    await item.save();

    const movement = await StockMovement.create({
      item: item._id,
      itemSku: item.sku,
      itemName: item.name,
      refCode,
      movementType,
      qtyDelta: delta,
      note,
      actorName: req.user.name,
    });

    res.json({ item, movement });
  }),
);

router.get(
  '/:id/movements',
  asyncHandler(async (req, res) => {
    const movements = await StockMovement.find({ item: req.params.id })
      .sort({ createdAt: -1 })
      .limit(50);
    res.json({ movements });
  }),
);

export default router;
