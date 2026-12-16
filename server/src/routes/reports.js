import { Router } from 'express';
import InventoryItem from '../models/InventoryItem.js';
import WorkOrder from '../models/WorkOrder.js';
import PurchaseOrder from '../models/PurchaseOrder.js';
import Invoice from '../models/Invoice.js';
import Inspection from '../models/Inspection.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/errors.js';

const router = Router();
router.use(requireAuth);

router.get(
  '/overview',
  asyncHandler(async (_req, res) => {
    const [inventory, workOrders, purchaseOrders, invoices, inspections] = await Promise.all([
      InventoryItem.find(),
      WorkOrder.find(),
      PurchaseOrder.find(),
      Invoice.find(),
      Inspection.find(),
    ]);

    const stockByWarehouse = inventory.reduce((acc, item) => {
      acc[item.warehouseCode] = (acc[item.warehouseCode] || 0) + item.qty * item.unitCost;
      return acc;
    }, {});

    res.json({
      generatedAt: new Date().toISOString(),
      inventoryCount: inventory.length,
      stockByWarehouse: Object.entries(stockByWarehouse).map(([warehouse, valuation]) => ({
        warehouse,
        valuation: Math.round(valuation),
      })),
      workOrderSummary: {
        total: workOrders.length,
        completed: workOrders.filter((w) => w.status === 'completed').length,
        active: workOrders.filter((w) => w.status === 'active').length,
        totalScrap: workOrders.reduce((s, w) => s + w.scrapCount, 0),
      },
      procurementTotal: purchaseOrders.reduce((s, p) => s + p.totalValue, 0),
      invoicedTotal: invoices.reduce((s, i) => s + i.totalAmount, 0),
      qualityInspectionsCount: inspections.length,
    });
  }),
);

export default router;
