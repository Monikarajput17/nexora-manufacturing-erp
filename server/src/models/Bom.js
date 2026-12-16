import mongoose from 'mongoose';

const bomComponentSchema = new mongoose.Schema(
  {
    materialSku: { type: String, required: true, trim: true },
    materialName: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['Raw Material', 'Component', 'Fastener', 'Consumable'],
      default: 'Component',
    },
    qtyPerUnit: { type: Number, required: true, min: 0.001 },
    unit: { type: String, required: true, trim: true },
    unitCost: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const bomSchema = new mongoose.Schema(
  {
    productSku: { type: String, required: true, unique: true, trim: true, uppercase: true },
    productName: { type: String, required: true, trim: true },
    revision: { type: String, default: 'Rev 1.0', trim: true },
    components: {
      type: [bomComponentSchema],
      validate: [(v) => v.length > 0, 'BOM must contain at least one component'],
    },
    laborProcessCost: { type: Number, default: 0, min: 0 },
    totalUnitCost: { type: Number, required: true, min: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export default mongoose.model('Bom', bomSchema);
