import mongoose from 'mongoose';

const expenseSchema = new mongoose.Schema(
  {
    voucherNo: { type: String, required: true, unique: true, trim: true },
    category: {
      type: String,
      enum: ['Raw Material', 'Power & Fuel', 'Maintenance', 'Logistics', 'Consumables', 'Overheads'],
      required: true,
    },
    description: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 1 },
    costCenter: { type: String, default: 'Pune Plant Common', trim: true },
    incurredAt: { type: Date, default: Date.now },
    recordedBy: { type: String, default: 'Finance Team', trim: true },
  },
  { timestamps: true },
);

export default mongoose.model('Expense', expenseSchema);
