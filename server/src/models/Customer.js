import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    segment: { type: String, enum: ['OEM', 'Industrial', 'Distributor'], default: 'Industrial' },
    accountOwner: { type: String, required: true, trim: true },
    creditLimit: { type: Number, min: 0, default: 2500000 },
    outstandingBalance: { type: Number, min: 0, default: 0 },
    ltv: { type: Number, min: 0, default: 0 },
    health: { type: String, enum: ['strong', 'watch', 'new'], default: 'strong' },
  },
  { timestamps: true },
);

export default mongoose.model('Customer', customerSchema);
