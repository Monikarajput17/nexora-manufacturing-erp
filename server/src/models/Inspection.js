import mongoose from 'mongoose';

const inspectionSchema = new mongoose.Schema(
  {
    inspectionNo: { type: String, required: true, unique: true, trim: true },
    woNumber: { type: String, required: true, trim: true },
    productName: { type: String, required: true, trim: true },
    lotSize: { type: Number, required: true, min: 1 },
    sampleChecked: { type: Number, required: true, min: 1 },
    passedCount: { type: Number, required: true, min: 0 },
    rejectedCount: { type: Number, required: true, min: 0 },
    yieldPct: { type: Number, required: true, min: 0, max: 100 },
    defectSummary: { type: String, default: 'None', trim: true },
    inspectorName: { type: String, default: 'QA Team', trim: true },
    status: { type: String, enum: ['passed', 'flagged', 'pending'], default: 'passed' },
  },
  { timestamps: true },
);

export default mongoose.model('Inspection', inspectionSchema);
