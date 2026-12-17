import mongoose from 'mongoose';

const plantSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    focus: { type: String, required: true, trim: true },
    status: { type: String, enum: ['active', 'maintenance'], default: 'active' },
  },
  { _id: false },
);

const systemConfigSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: 'default' },
    companyName: { type: String, required: true, trim: true, maxlength: 140 },
    location: { type: String, required: true, trim: true, maxlength: 240 },
    currency: { type: String, default: 'INR', trim: true },
    plants: { type: [plantSchema], default: [] },
  },
  { timestamps: true },
);

export default mongoose.model('SystemConfig', systemConfigSchema);
