import { Router } from 'express';
import { z } from 'zod';
import Customer from '../models/Customer.js';
import Lead from '../models/Lead.js';
import SalesOrder from '../models/SalesOrder.js';
import Invoice from '../models/Invoice.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ApiError, asyncHandler } from '../utils/errors.js';
import { generateDocCode } from '../utils/codeGen.js';

const router = Router();
router.use(requireAuth);

const createCustomerSchema = z.object({
  code: z.string().trim().min(3).max(24),
  name: z.string().trim().min(2).max(120),
  city: z.string().trim().min(2).max(80),
  segment: z.enum(['OEM', 'Industrial', 'Distributor']).default('Industrial'),
  creditLimit: z.coerce.number().min(0).default(2000000),
});

const updateCustomerSchema = createCustomerSchema
  .omit({ code: true })
  .extend({
    health: z.enum(['strong', 'watch', 'new']).optional(),
  })
  .partial();

const createLeadSchema = z.object({
  companyName: z.string().trim().min(2).max(120),
  contactPerson: z.string().trim().min(2).max(100),
  estimatedValue: z.coerce.number().min(1000),
  probability: z.coerce.number().min(0).max(100).default(35),
  stage: z.enum(['Discovery', 'Qualified', 'Proposal', 'Negotiation', 'Won']).default('Discovery'),
});

const createSoSchema = z.object({
  customerId: z.string().min(1),
  deliveryDate: z.coerce.date(),
  status: z.enum(['quotation', 'confirmed', 'in-production', 'dispatched']).default('confirmed'),
  lines: z
    .array(
      z.object({
        productSku: z.string().trim().min(2),
        productName: z.string().trim().min(2),
        qty: z.coerce.number().int().min(1),
        unitPrice: z.coerce.number().min(0),
      }),
    )
    .min(1),
});

router.get(
  '/customers',
  asyncHandler(async (_req, res) => {
    const customers = await Customer.find().sort({ ltv: -1 });
    res.json({ customers });
  }),
);

router.post(
  '/customers',
  requireRole('admin', 'sales_exec'),
  validate({ body: createCustomerSchema }),
  asyncHandler(async (req, res) => {
    const customer = await Customer.create({
      ...req.body,
      accountOwner: req.user.name,
      health: 'new',
    });
    res.status(201).json({ customer });
  }),
);

router.patch(
  '/customers/:id',
  requireRole('admin', 'sales_exec'),
  validate({ body: updateCustomerSchema }),
  asyncHandler(async (req, res) => {
    const customer = await Customer.findByIdAndUpdate(req.params.id, req.body, {
      returnDocument: 'after',
      runValidators: true,
    });
    if (!customer) throw new ApiError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found');
    res.json({ customer });
  }),
);

router.get(
  '/leads',
  asyncHandler(async (_req, res) => {
    const leads = await Lead.find().sort({ createdAt: -1 });
    res.json({ leads });
  }),
);

router.post(
  '/leads',
  requireRole('admin', 'sales_exec'),
  validate({ body: createLeadSchema }),
  asyncHandler(async (req, res) => {
    const lead = await Lead.create({
      ...req.body,
      leadNo: generateDocCode('LD', 3),
      ownerName: req.user.name,
    });
    res.status(201).json({ lead });
  }),
);

router.patch(
  '/leads/:id/stage',
  requireRole('admin', 'sales_exec'),
  validate({
    body: z.object({
      stage: z.enum(['Discovery', 'Qualified', 'Proposal', 'Negotiation', 'Won']),
    }),
  }),
  asyncHandler(async (req, res) => {
    const lead = await Lead.findByIdAndUpdate(
      req.params.id,
      { stage: req.body.stage },
      { returnDocument: 'after' },
    );
    if (!lead) throw new ApiError(404, 'LEAD_NOT_FOUND', 'Lead not found');
    res.json({ lead });
  }),
);

router.get(
  '/orders',
  asyncHandler(async (_req, res) => {
    const orders = await SalesOrder.find().sort({ createdAt: -1 });
    res.json({ orders });
  }),
);

router.post(
  '/orders',
  requireRole('admin', 'sales_exec', 'plant_manager'),
  validate({ body: createSoSchema }),
  asyncHandler(async (req, res) => {
    const customer = await Customer.findById(req.body.customerId);
    if (!customer) throw new ApiError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found');

    const totalValue = req.body.lines.reduce((s, l) => s + l.qty * l.unitPrice, 0);
    const order = await SalesOrder.create({
      soNumber: generateDocCode('SO', 4),
      customer: customer._id,
      customerName: customer.name,
      lines: req.body.lines,
      totalValue: Math.round(totalValue),
      status: req.body.status,
      deliveryDate: req.body.deliveryDate,
    });
    res.status(201).json({ order });
  }),
);

router.patch(
  '/orders/:id/status',
  requireRole('admin', 'sales_exec', 'plant_manager'),
  validate({
    body: z.object({
      status: z.enum(['quotation', 'confirmed', 'in-production', 'dispatched']),
    }),
  }),
  asyncHandler(async (req, res) => {
    const order = await SalesOrder.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { returnDocument: 'after' },
    );
    if (!order) throw new ApiError(404, 'SO_NOT_FOUND', 'Sales order not found');
    res.json({ order });
  }),
);

router.post(
  '/orders/:id/invoice',
  requireRole('admin', 'sales_exec', 'finance_officer'),
  asyncHandler(async (req, res) => {
    const order = await SalesOrder.findById(req.params.id);
    if (!order) throw new ApiError(404, 'SO_NOT_FOUND', 'Sales order not found');

    const existing = await Invoice.findOne({ soNumber: order.soNumber });
    if (existing) {
      throw new ApiError(409, 'INVOICE_EXISTS', `Invoice ${existing.invoiceNumber} already exists for ${order.soNumber}`);
    }

    const subtotal = order.totalValue;
    const gstAmount = Math.round(subtotal * 0.18);
    const totalAmount = subtotal + gstAmount;
    const invoice = await Invoice.create({
      invoiceNumber: generateDocCode('INV-2026', 3),
      customer: order.customer,
      customerName: order.customerName,
      soNumber: order.soNumber,
      subtotal,
      gstAmount,
      totalAmount,
      status: 'sent',
      issuedAt: new Date(),
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    });

    await Customer.findByIdAndUpdate(order.customer, {
      $inc: { outstandingBalance: totalAmount, ltv: totalAmount },
    });
    res.status(201).json({ invoice });
  }),
);

router.delete(
  '/leads/:id',
  requireRole('admin', 'sales_exec'),
  asyncHandler(async (req, res) => {
    const lead = await Lead.findByIdAndDelete(req.params.id);
    if (!lead) throw new ApiError(404, 'LEAD_NOT_FOUND', 'Lead not found');
    res.json({ deleted: true, id: req.params.id });
  }),
);

export default router;
