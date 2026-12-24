import mongoose from 'mongoose';

export const PRODUCTION_STAGES = [
  'Planned',
  'Machining',
  'Assembly',
  'Testing',
  'Completed',
];

const workOrderSchema = new mongoose.Schema(
  {
    woNumber: { type: String, required: true, unique: true, trim: true },
    productSku: { type: String, required: true, trim: true },
    productName: { type: String, required: true, trim: true },
    targetQty: { type: Number, required: true, min: 1 },
    completedQty: { type: Number, default: 0, min: 0 },
    scrapCount: { type: Number, default: 0, min: 0 },
    stage: { type: String, enum: PRODUCTION_STAGES, default: 'Planned' },
    lineName: { type: String, required: true, trim: true },
    priority: { type: String, enum: ['normal', 'high', 'urgent'], default: 'normal' },
    status: {
      type: String,
      enum: ['queued', 'active', 'hold', 'completed'],
      default: 'queued',
    },
    dueDate: { type: Date, required: true },
    materialsPosted: { type: Boolean, default: false },
    finishedGoodsPosted: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export default mongoose.model('WorkOrder', workOrderSchema);
