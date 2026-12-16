import mongoose from 'mongoose';

const leaveRequestSchema = new mongoose.Schema(
  {
    requestNo: { type: String, required: true, unique: true, trim: true },
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
    employeeName: { type: String, required: true, trim: true },
    department: { type: String, required: true, trim: true },
    leaveType: { type: String, enum: ['Casual', 'Sick', 'Earned'], required: true },
    fromDate: { type: Date, required: true },
    toDate: { type: Date, required: true },
    reason: { type: String, required: true, trim: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    reviewedBy: { type: String, default: '', trim: true },
  },
  { timestamps: true },
);

export default mongoose.model('LeaveRequest', leaveRequestSchema);
