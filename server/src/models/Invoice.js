import mongoose from 'mongoose';

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: { type: String, required: true, unique: true, trim: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    customerName: { type: String, required: true, trim: true },
    soNumber: { type: String, default: 'DIRECT', trim: true },
    subtotal: { type: Number, required: true, min: 0 },
    gstAmount: { type: Number, required: true, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['draft', 'sent', 'partial', 'paid', 'overdue'],
      default: 'sent',
    },
    issuedAt: { type: Date, default: Date.now },
    dueDate: { type: Date, required: true },
  },
  { timestamps: true },
);

export default mongoose.model('Invoice', invoiceSchema);
