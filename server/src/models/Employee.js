import mongoose from 'mongoose';

const employeeSchema = new mongoose.Schema(
  {
    empCode: { type: String, required: true, unique: true, trim: true },
    fullName: { type: String, required: true, trim: true },
    department: { type: String, required: true, trim: true },
    designation: { type: String, required: true, trim: true },
    shift: { type: String, enum: ['Shift A', 'Shift B', 'General'], default: 'General' },
    attendanceStatus: {
      type: String,
      enum: ['present', 'leave', 'absent'],
      default: 'present',
    },
    attendancePct: { type: Number, min: 0, max: 100, default: 95 },
    monthlyCtc: { type: Number, min: 0, default: 45000 },
  },
  { timestamps: true },
);

export default mongoose.model('Employee', employeeSchema);
