import mongoose from 'mongoose';

const capaSchema = new mongoose.Schema(
  {
    capaNo: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true, trim: true },
    sourceRef: { type: String, default: 'Internal QA', trim: true },
    rootCause: { type: String, default: 'Pending investigation', trim: true },
    ownerName: { type: String, required: true, trim: true },
    severity: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
    status: { type: String, enum: ['open', 'in-progress', 'closed'], default: 'open' },
    dueDate: { type: Date, required: true },
  },
  { timestamps: true },
);

export default mongoose.model('Capa', capaSchema);
