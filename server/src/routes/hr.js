import { Router } from 'express';
import { z } from 'zod';
import Employee from '../models/Employee.js';
import LeaveRequest from '../models/LeaveRequest.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ApiError, asyncHandler } from '../utils/errors.js';

const router = Router();
router.use(requireAuth);

const createEmployeeSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  department: z.string().trim().min(2).max(60),
  designation: z.string().trim().min(2).max(80),
  shift: z.enum(['Shift A', 'Shift B', 'General']).default('General'),
  monthlyCtc: z.coerce.number().min(10000).max(500000),
});

const createLeaveSchema = z.object({
  employeeId: z.string().min(1),
  leaveType: z.enum(['Casual', 'Sick', 'Earned']),
  fromDate: z.coerce.date(),
  toDate: z.coerce.date(),
  reason: z.string().trim().min(3).max(200),
});

router.get(
  '/employees',
  asyncHandler(async (_req, res) => {
    const employees = await Employee.find().sort({ empCode: 1 });
    const grossMonthlyPayroll = employees.reduce((s, e) => s + e.monthlyCtc, 0);
    res.json({
      employees,
      simulatedPayroll: {
        simulated: true,
        label: 'Simulated Monthly Payroll Summary',
        headcount: employees.length,
        grossMonthlyPayroll,
        estimatedDeductions: Math.round(grossMonthlyPayroll * 0.12),
        netDisbursal: Math.round(grossMonthlyPayroll * 0.88),
      },
    });
  }),
);

router.post(
  '/employees',
  requireRole('admin', 'hr_manager'),
  validate({ body: createEmployeeSchema }),
  asyncHandler(async (req, res) => {
    const employee = await Employee.create({
      ...req.body,
      empCode: `NX-E${Math.floor(200 + Math.random() * 790)}`,
    });
    res.status(201).json({ employee });
  }),
);

router.get(
  '/leaves',
  asyncHandler(async (_req, res) => {
    const leaves = await LeaveRequest.find().sort({ createdAt: -1 });
    res.json({ leaves });
  }),
);

router.post(
  '/leaves',
  validate({ body: createLeaveSchema }),
  asyncHandler(async (req, res) => {
    if (req.body.toDate < req.body.fromDate) {
      throw new ApiError(400, 'INVALID_DATE_RANGE', 'End date must be on or after start date');
    }
    const employee = await Employee.findById(req.body.employeeId);
    if (!employee) throw new ApiError(404, 'EMPLOYEE_NOT_FOUND', 'Employee not found');

    const leave = await LeaveRequest.create({
      requestNo: `LV-${Math.floor(210 + Math.random() * 780)}`,
      employee: employee._id,
      employeeName: employee.fullName,
      department: employee.department,
      leaveType: req.body.leaveType,
      fromDate: req.body.fromDate,
      toDate: req.body.toDate,
      reason: req.body.reason,
      status: 'pending',
    });
    res.status(201).json({ leave });
  }),
);

router.patch(
  '/leaves/:id/decision',
  requireRole('admin', 'hr_manager', 'plant_manager'),
  validate({ body: z.object({ status: z.enum(['approved', 'rejected']) }) }),
  asyncHandler(async (req, res) => {
    const leave = await LeaveRequest.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status, reviewedBy: req.user.name },
      { returnDocument: 'after' },
    );
    if (!leave) throw new ApiError(404, 'LEAVE_NOT_FOUND', 'Leave request not found');
    res.json({ leave });
  }),
);

export default router;
