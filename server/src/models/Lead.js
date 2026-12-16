import mongoose from 'mongoose';

const leadSchema = new mongoose.Schema(
  {
    leadNo: { type: String, required: true, unique: true, trim: true },
    companyName: { type: String, required: true, trim: true },
    contactPerson: { type: String, required: true, trim: true },
    stage: {
      type: String,
      enum: ['Discovery', 'Qualified', 'Proposal', 'Negotiation', 'Won'],
      default: 'Discovery',
    },
    estimatedValue: { type: Number, required: true, min: 0 },
    probability: { type: Number, min: 0, max: 100, default: 30 },
    ownerName: { type: String, required: true, trim: true },
  },
  { timestamps: true },
);

export default mongoose.model('Lead', leadSchema);
