import mongoose from 'mongoose';

const inventoryItemSchema = new mongoose.Schema(
  {
    sku: { type: String, required: true, unique: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    itemType: {
      type: String,
      enum: ['raw', 'component', 'finished', 'consumable'],
      required: true,
    },
    qty: { type: Number, required: true, min: 0 },
    unit: { type: String, required: true, trim: true },
    reorderLevel: { type: Number, required: true, min: 0 },
    unitCost: { type: Number, required: true, min: 0 },
    warehouseCode: {
      type: String,
      enum: ['WH-CHK-01', 'WH-BHS-01', 'WH-FG-01', 'WH-QA-01'],
      required: true,
    },
    locationBin: { type: String, default: 'A-01', trim: true },
  },
  { timestamps: true },
);

inventoryItemSchema.virtual('stockStatus').get(function getStockStatus() {
  if (this.qty <= this.reorderLevel * 0.6) return 'critical';
  if (this.qty <= this.reorderLevel) return 'low';
  return 'optimal';
});

inventoryItemSchema.virtual('totalValue').get(function getTotalValue() {
  return Math.round(this.qty * this.unitCost);
});

inventoryItemSchema.set('toJSON', {
  virtuals: true,
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('InventoryItem', inventoryItemSchema);
