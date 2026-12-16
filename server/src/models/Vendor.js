import mongoose from 'mongoose';

const vendorSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    rating: { type: Number, min: 1, max: 5, default: 4.2 },
    onTimeRate: { type: Number, min: 0, max: 100, default: 90 },
    totalSpend: { type: Number, min: 0, default: 0 },
    status: { type: String, enum: ['preferred', 'active', 'watch'], default: 'active' },
  },
  { timestamps: true },
);

export default mongoose.model('Vendor', vendorSchema);
