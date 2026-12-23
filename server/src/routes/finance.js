import { Router } from 'express';
import { z } from 'zod';
import Invoice from '../models/Invoice.js';
import Customer from '../models/Customer.js';
import PurchaseOrder from '../models/PurchaseOrder.js';
import Expense from '../models/Expense.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ApiError, asyncHandler } from '../utils/errors.js';
import { generateDocCode } from '../utils/codeGen.js';

const router = Router();
router.use(requireAuth);

const createExpenseSchema = z.object({
  category: z.enum(['Raw Material', 'Power & Fuel', 'Maintenance', 'Logistics', 'Consumables', 'Overheads']),
  description: z.string().trim().min(3).max(200),
  amount: z.coerce.number().min(1),
  costCenter: z.string().trim().min(2).max(80).default('Pune Plant Common'),
});

router.get(
  '/summary',
  asyncHandler(async (_req, res) => {
    const [invoices, purchaseOrders, expenses] = await Promise.all([
      Invoice.find().sort({ issuedAt: -1 }),
      PurchaseOrder.find({ status: { $nin: ['received', 'cancelled'] } }).sort({ eta: 1 }),
      Expense.find().sort({ incurredAt: -1 }),
    ]);

    const receivables = invoices.filter((i) => i.status !== 'paid');
    const totalReceivable = receivables.reduce((s, i) => s + i.totalAmount, 0);
    const totalPayable = purchaseOrders.reduce((s, p) => s + p.totalValue, 0);
    const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);

    const outputGst = invoices.reduce((s, i) => s + i.gstAmount, 0);
    const simulatedInputGst = Math.round(totalPayable * 0.18 + totalExpenses * 0.12);

    res.json({
      totals: {
        totalReceivable,
        totalPayable,
        totalExpenses,
        overdueCount: invoices.filter((i) => i.status === 'overdue').length,
      },
      invoices,
      payables: purchaseOrders.map((p) => ({
        _id: p._id,
        poNumber: p.poNumber,
        vendorName: p.vendorName,
        amount: p.totalValue,
        eta: p.eta,
        status: p.status,
      })),
      expenses,
      bankIntegration: {
        connected: false,
        mode: 'manual-internal-ledger',
        note: 'No live banking or payment gateway API connected. Marking an invoice paid updates internal records only.',
      },
      simulatedGst: {
        simulated: true,
        label: 'Simulated GSTR-3B Snapshot (Illustrative Estimate Only — Not Portal Filing)',
        outputGst,
        inputCreditGst: simulatedInputGst,
        netPayable: Math.max(0, outputGst - simulatedInputGst),
      },
    });
  }),
);

router.patch(
  '/invoices/:id/status',
  requireRole('admin', 'finance_officer'),
  validate({ body: z.object({ status: z.enum(['draft', 'sent', 'partial', 'paid', 'overdue']) }) }),
  asyncHandler(async (req, res) => {
    const existing = await Invoice.findById(req.params.id);
    if (!existing) throw new ApiError(404, 'INVOICE_NOT_FOUND', 'Invoice not found');

    const wasPaid = existing.status === 'paid';
    const nextPaid = req.body.status === 'paid';
    existing.status = req.body.status;
    await existing.save();

    if (wasPaid !== nextPaid) {
      const cust = await Customer.findById(existing.customer);
      if (cust) {
        if (!wasPaid && nextPaid) {
          cust.outstandingBalance = Math.max(0, cust.outstandingBalance - existing.totalAmount);
        } else if (wasPaid && !nextPaid) {
          cust.outstandingBalance += existing.totalAmount;
        }
        await cust.save();
      }
    }

    res.json({ invoice: existing });
  }),
);

router.delete(
  '/expenses/:id',
  requireRole('admin', 'finance_officer'),
  asyncHandler(async (req, res) => {
    const expense = await Expense.findByIdAndDelete(req.params.id);
    if (!expense) throw new ApiError(404, 'EXPENSE_NOT_FOUND', 'Expense voucher not found');
    res.json({ deleted: true, id: req.params.id });
  }),
);

router.post(
  '/expenses',
  requireRole('admin', 'finance_officer', 'plant_manager'),
  validate({ body: createExpenseSchema }),
  asyncHandler(async (req, res) => {
    const expense = await Expense.create({
      ...req.body,
      voucherNo: generateDocCode('EXP', 3),
      recordedBy: req.user.name,
    });
    res.status(201).json({ expense });
  }),
);

export default router;
