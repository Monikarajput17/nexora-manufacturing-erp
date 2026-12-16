import mongoose from 'mongoose';

const salesLineSchema = new mongoose.Schema(
  {
    productSku: { type: String, required: true, trim: true },
    productName: { type: String, required: true, trim: true },
    qty: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const salesOrderSchema = new mongoose.Schema(
  {
    soNumber: { type: String, required: true, unique: true, trim: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    customerName: { type: String, required: true, trim: true },
    lines: { type: [salesLineSchema], validate: [(v) => v.length > 0, 'At least one order line required'] },
    totalValue: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['quotation', 'confirmed', 'in-production', 'dispatched'],
      default: 'quotation',
    },
    deliveryDate: { type: Date, required: true },
  },
  { timestamps: true },
);

export default mongoose.model('SalesOrder', salesOrderSchema);
