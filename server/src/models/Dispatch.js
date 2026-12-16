import mongoose from 'mongoose';

const dispatchSchema = new mongoose.Schema(
  {
    dispatchNumber: { type: String, required: true, unique: true, trim: true },
    soNumber: { type: String, required: true, trim: true },
    customerName: { type: String, required: true, trim: true },
    vehicleNo: { type: String, default: 'Pending Assignment', trim: true },
    carrierName: { type: String, default: 'Sahyadri Freight Logistics', trim: true },
    destinationCity: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['planned', 'loading', 'in-transit', 'delivered'],
      default: 'planned',
    },
    simulatedEwayRef: { type: String, default: 'SIM-EWB-PENDING', trim: true },
    simulatedEwayStatus: {
      type: String,
      enum: ['pending', 'generated', 'active', 'closed'],
      default: 'pending',
    },
    eta: { type: Date, required: true },
  },
  { timestamps: true },
);

export default mongoose.model('Dispatch', dispatchSchema);
