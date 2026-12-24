import { Router } from 'express';
import InventoryItem from '../models/InventoryItem.js';
import WorkOrder from '../models/WorkOrder.js';
import PurchaseOrder from '../models/PurchaseOrder.js';
import SalesOrder from '../models/SalesOrder.js';
import Invoice from '../models/Invoice.js';
import Inspection from '../models/Inspection.js';
import Capa from '../models/Capa.js';
import Employee from '../models/Employee.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/errors.js';

const router = Router();
router.use(requireAuth);

router.get(
  '/summary',
  asyncHandler(async (_req, res) => {
    const [items, workOrders, purchaseOrders, salesOrders, invoices, inspections, openCapas, employees] =
      await Promise.all([
        InventoryItem.find(),
        WorkOrder.find(),
        PurchaseOrder.find(),
        SalesOrder.find(),
        Invoice.find(),
        Inspection.find(),
        Capa.countDocuments({ status: { $ne: 'closed' } }),
        Employee.find(),
      ]);

    const inventoryValuation = items.reduce((sum, item) => sum + item.qty * item.unitCost, 0);
    const lowStockItems = items.filter((item) => item.qty <= item.reorderLevel);
    const activeWorkOrders = workOrders.filter((w) => w.status === 'active' || w.status === 'queued');
    const pendingPOs = purchaseOrders.filter((p) => p.status !== 'received' && p.status !== 'cancelled');
    const totalSalesPipeline = salesOrders.reduce((sum, so) => sum + so.totalValue, 0);
    const totalReceivables = invoices
      .filter((inv) => inv.status !== 'paid')
      .reduce((sum, inv) => sum + inv.totalAmount, 0);

    const avgYield =
      inspections.length > 0
        ? Number((inspections.reduce((s, i) => s + i.yieldPct, 0) / inspections.length).toFixed(1))
        : 100;

    const presentEmployees = employees.filter((e) => e.attendanceStatus === 'present').length;

    // Explicitly labeled simulated shop-floor telemetry for Pune plant lines
    const simulatedTelemetry = {
      simulated: true,
      label: 'Simulated Pune Shop-Floor Telemetry',
      updatedAt: new Date().toISOString(),
      lines: [
        { line: 'Line P1 — CNC Machining', oeePct: 88, activeMachine: '5-Axis Haas VF4', tempC: 54, status: 'running' },
        { line: 'Line P2 — Valve Assembly', oeePct: 91, activeMachine: 'Servo Torque Cell #2', tempC: 36, status: 'running' },
        { line: 'Line P3 — Actuator Calibration', oeePct: 79, activeMachine: 'Pneumatic Rig #3', tempC: 41, status: 'running' },
        { line: 'Line P4 — Pressure Testing', oeePct: 84, activeMachine: 'Hydrostatic Bench #1', tempC: 38, status: 'running' },
      ],
    };

    res.json({
      company: {
        name: 'Nexora Industrial Works',
        location: 'Pune, India',
      },
      kpis: {
        inventoryValuation: Math.round(inventoryValuation),
        lowStockCount: lowStockItems.length,
        activeWorkOrderCount: activeWorkOrders.length,
        pendingPoCount: pendingPOs.length,
        salesOrderValue: totalSalesPipeline,
        receivablesOutstanding: totalReceivables,
        avgFirstPassYield: avgYield,
        openCapaCount: openCapas,
        headcountPresent: presentEmployees,
        headcountTotal: employees.length,
      },
      lowStockAlerts: lowStockItems.slice(0, 5).map((i) => ({
        sku: i.sku,
        name: i.name,
        qty: i.qty,
        reorderLevel: i.reorderLevel,
        unit: i.unit,
        warehouseCode: i.warehouseCode,
      })),
      monthlyRevenueTrend: [
        { month: 'Jul', revenue: 3250000, cost: 2380000 },
        { month: 'Aug', revenue: 3580000, cost: 2540000 },
        { month: 'Sep', revenue: 3920000, cost: 2790000 },
        { month: 'Oct', revenue: 3740000, cost: 2680000 },
        { month: 'Nov', revenue: 4210000, cost: 2940000 },
        { month: 'Dec', revenue: 4480000, cost: 3090000 },
      ],
      simulatedTelemetry,
    });
  }),
);

export default router;
