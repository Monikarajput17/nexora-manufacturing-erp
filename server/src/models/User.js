import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

export const ROLES = [
  'admin',
  'plant_manager',
  'inventory_manager',
  'qa_lead',
  'finance_officer',
  'sales_exec',
  'hr_manager',
  'viewer',
];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: 'viewer' },
    department: { type: String, default: 'Operations', trim: true },
    unit: { type: String, default: 'Pune Chakan Unit 1', trim: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

userSchema.methods.setPassword = async function setPassword(plaintext) {
  const salt = await bcrypt.genSalt(10);
  this.passwordHash = await bcrypt.hash(plaintext, salt);
};

userSchema.methods.verifyPassword = function verifyPassword(plaintext) {
  return bcrypt.compare(plaintext, this.passwordHash);
};

userSchema.set('toJSON', {
  virtuals: true,
  transform: (_doc, ret) => {
    delete ret.passwordHash;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('User', userSchema);
