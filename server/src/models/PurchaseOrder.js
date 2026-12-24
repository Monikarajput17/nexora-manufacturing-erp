import mongoose from 'mongoose';

const purchaseLineSchema = new mongoose.Schema(
  {
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem', required: true },
    sku: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    qty: { type: Number, required: true, min: 0.01 },
    rate: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const purchaseOrderSchema = new mongoose.Schema(
  {
    poNumber: { type: String, required: true, unique: true, trim: true },
    vendor: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
    vendorName: { type: String, required: true, trim: true },
    lines: { type: [purchaseLineSchema], validate: [(v) => v.length > 0, 'At least one PO line required'] },
    totalValue: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['draft', 'pending', 'approved', 'in-transit', 'received', 'cancelled'],
      default: 'pending',
    },
    eta: { type: Date, required: true },
    grnPosted: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export default mongoose.model('PurchaseOrder', purchaseOrderSchema);
