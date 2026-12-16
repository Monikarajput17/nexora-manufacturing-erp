import { Router } from 'express';
import { z } from 'zod';
import Dispatch from '../models/Dispatch.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ApiError, asyncHandler } from '../utils/errors.js';

const router = Router();
router.use(requireAuth);

const DISPATCH_FLOW = ['planned', 'loading', 'in-transit', 'delivered'];
const EWAY_FLOW = ['pending', 'generated', 'active', 'closed'];

const createDispatchSchema = z.object({
  soNumber: z.string().trim().min(2).max(30),
  customerName: z.string().trim().min(2).max(120),
  vehicleNo: z.string().trim().max(30).default('Pending Assignment'),
  carrierName: z.string().trim().max(80).default('Sahyadri Freight Logistics'),
  destinationCity: z.string().trim().min(2).max(80),
  eta: z.coerce.date(),
});

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const dispatches = await Dispatch.find().sort({ createdAt: -1 });
    res.json({ dispatches, simulatedEwayNote: 'e-Way Bill references are simulated for demo use' });
  }),
);

router.post(
  '/',
  requireRole('admin', 'inventory_manager', 'sales_exec', 'plant_manager'),
  validate({ body: createDispatchSchema }),
  asyncHandler(async (req, res) => {
    const hasVehicle = req.body.vehicleNo && req.body.vehicleNo !== 'Pending Assignment';
    const dispatch = await Dispatch.create({
      ...req.body,
      dispatchNumber: `DSP-${Math.floor(6200 + Math.random() * 3700)}`,
      status: hasVehicle ? 'loading' : 'planned',
      simulatedEwayRef: hasVehicle ? `SIM-EWB-${Math.floor(910000 + Math.random() * 89000)}` : 'SIM-EWB-PENDING',
      simulatedEwayStatus: hasVehicle ? 'generated' : 'pending',
    });
    res.status(201).json({ dispatch });
  }),
);

router.post(
  '/:id/advance',
  requireRole('admin', 'inventory_manager', 'plant_manager'),
  asyncHandler(async (req, res) => {
    const dispatch = await Dispatch.findById(req.params.id);
    if (!dispatch) throw new ApiError(404, 'DISPATCH_NOT_FOUND', 'Dispatch record not found');

    const idx = DISPATCH_FLOW.indexOf(dispatch.status);
    if (idx === DISPATCH_FLOW.length - 1) {
      throw new ApiError(400, 'ALREADY_DELIVERED', `${dispatch.dispatchNumber} is already delivered`);
    }

    const nextIdx = idx + 1;
    dispatch.status = DISPATCH_FLOW[nextIdx];
    dispatch.simulatedEwayStatus = EWAY_FLOW[nextIdx];
    if (dispatch.simulatedEwayRef === 'SIM-EWB-PENDING') {
      dispatch.simulatedEwayRef = `SIM-EWB-${Math.floor(910000 + Math.random() * 89000)}`;
    }
    await dispatch.save();
    res.json({ dispatch });
  }),
);

export default router;
