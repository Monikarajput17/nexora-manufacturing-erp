import { Router } from 'express';
import { z } from 'zod';
import Vendor from '../models/Vendor.js';
import PurchaseOrder from '../models/PurchaseOrder.js';
import InventoryItem from '../models/InventoryItem.js';
import StockMovement from '../models/StockMovement.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ApiError, asyncHandler } from '../utils/errors.js';
import { generateDocCode } from '../utils/codeGen.js';

const router = Router();
router.use(requireAuth);

const createVendorSchema = z.object({
  code: z.string().trim().min(3).max(24),
  name: z.string().trim().min(2).max(120),
  city: z.string().trim().min(2).max(80),
  category: z.string().trim().min(2).max(80),
  rating: z.coerce.number().min(1).max(5).default(4.2),
  onTimeRate: z.coerce.number().min(0).max(100).default(90),
  status: z.enum(['preferred', 'active', 'watch']).default('active'),
});

const updateVendorSchema = createVendorSchema.omit({ code: true }).partial();

const poStatusSchema = z.object({
  status: z.enum(['draft', 'pending', 'approved', 'in-transit', 'cancelled']),
});

const createPoSchema = z.object({
  vendorId: z.string().min(1),
  eta: z.coerce.date(),
  lines: z
    .array(
      z.object({
        itemId: z.string().min(1),
        qty: z.coerce.number().positive(),
        rate: z.coerce.number().min(0),
      }),
    )
    .min(1),
});

router.get(
  '/vendors',
  asyncHandler(async (_req, res) => {
    const vendors = await Vendor.find().sort({ totalSpend: -1 });
    res.json({ vendors });
  }),
);

router.post(
  '/vendors',
  requireRole('admin', 'inventory_manager', 'plant_manager'),
  validate({ body: createVendorSchema }),
  asyncHandler(async (req, res) => {
    const vendor = await Vendor.create(req.body);
    res.status(201).json({ vendor });
  }),
);

router.patch(
  '/vendors/:id',
  requireRole('admin', 'inventory_manager', 'plant_manager'),
  validate({ body: updateVendorSchema }),
  asyncHandler(async (req, res) => {
    const vendor = await Vendor.findByIdAndUpdate(req.params.id, req.body, {
      returnDocument: 'after',
      runValidators: true,
    });
    if (!vendor) throw new ApiError(404, 'VENDOR_NOT_FOUND', 'Vendor does not exist');
    res.json({ vendor });
  }),
);

router.get(
  '/orders',
  asyncHandler(async (_req, res) => {
    const orders = await PurchaseOrder.find().sort({ createdAt: -1 });
    res.json({ orders });
  }),
);

router.post(
  '/orders',
  requireRole('admin', 'inventory_manager', 'plant_manager'),
  validate({ body: createPoSchema }),
  asyncHandler(async (req, res) => {
    const vendor = await Vendor.findById(req.body.vendorId);
    if (!vendor) throw new ApiError(404, 'VENDOR_NOT_FOUND', 'Vendor does not exist');

    const itemIds = req.body.lines.map((l) => l.itemId);
    const items = await InventoryItem.find({ _id: { $in: itemIds } });
    const itemMap = new Map(items.map((i) => [i._id.toString(), i]));

    const resolvedLines = req.body.lines.map((line) => {
      const inv = itemMap.get(line.itemId);
      if (!inv) {
        throw new ApiError(404, 'ITEM_NOT_FOUND', `Inventory item ${line.itemId} not found`);
      }
      return {
        item: inv._id,
        sku: inv.sku,
        description: inv.name,
        qty: line.qty,
        rate: line.rate,
      };
    });

    const totalValue = resolvedLines.reduce((sum, l) => sum + l.qty * l.rate, 0);
    const poNumber = generateDocCode('PO', 4);

    const order = await PurchaseOrder.create({
      poNumber,
      vendor: vendor._id,
      vendorName: vendor.name,
      lines: resolvedLines,
      totalValue: Math.round(totalValue),
      status: 'pending',
      eta: req.body.eta,
      grnPosted: false,
    });

    res.status(201).json({ order });
  }),
);

router.patch(
  '/orders/:id/status',
  requireRole('admin', 'inventory_manager', 'plant_manager'),
  validate({ body: poStatusSchema }),
  asyncHandler(async (req, res) => {
    const po = await PurchaseOrder.findById(req.params.id);
    if (!po) throw new ApiError(404, 'PO_NOT_FOUND', 'Purchase order not found');
    if (po.grnPosted || po.status === 'received') {
      throw new ApiError(400, 'PO_ALREADY_RECEIVED', 'Cannot change status after GRN is posted');
    }
    po.status = req.body.status;
    await po.save();
    res.json({ order: po });
  }),
);

router.post(
  '/orders/:id/grn',
  requireRole('admin', 'inventory_manager', 'plant_manager'),
  asyncHandler(async (req, res) => {
    const po = await PurchaseOrder.findById(req.params.id);
    if (!po) throw new ApiError(404, 'PO_NOT_FOUND', 'Purchase order not found');
    if (po.grnPosted) {
      throw new ApiError(409, 'GRN_ALREADY_POSTED', `GRN already posted for ${po.poNumber}`);
    }
    if (po.status === 'cancelled') {
      throw new ApiError(400, 'PO_CANCELLED', `Cannot post GRN for cancelled PO ${po.poNumber}`);
    }

    const resolved = [];
    for (const line of po.lines) {
      const inv = await InventoryItem.findById(line.item);
      if (!inv) {
        throw new ApiError(400, 'ITEM_MISSING', `Inventory item ${line.sku} referenced by ${po.poNumber} no longer exists`);
      }
      resolved.push({ line, inv });
    }

    for (const { line, inv } of resolved) {
      inv.qty = Number((inv.qty + line.qty).toFixed(3));
      await inv.save();
      await StockMovement.create({
        item: inv._id,
        itemSku: inv.sku,
        itemName: inv.name,
        refCode: `GRN-${po.poNumber}`,
        movementType: 'IN',
        qtyDelta: line.qty,
        note: `Goods receipt posted from ${po.poNumber}`,
        actorName: req.user.name,
      });
    }

    po.status = 'received';
    po.grnPosted = true;
    await po.save();

    await Vendor.findByIdAndUpdate(po.vendor, { $inc: { totalSpend: po.totalValue } });

    res.json({ order: po });
  }),
);

router.delete(
  '/orders/:id',
  requireRole('admin', 'inventory_manager'),
  asyncHandler(async (req, res) => {
    const po = await PurchaseOrder.findById(req.params.id);
    if (!po) throw new ApiError(404, 'PO_NOT_FOUND', 'Purchase order not found');
    if (po.grnPosted || po.status === 'received') {
      throw new ApiError(400, 'CANNOT_DELETE_RECEIVED_PO', 'Cannot delete a PO after GRN is posted');
    }
    await PurchaseOrder.findByIdAndDelete(req.params.id);
    res.json({ deleted: true, id: req.params.id });
  }),
);

export default router;
