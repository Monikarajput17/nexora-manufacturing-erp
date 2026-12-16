import mongoose from 'mongoose';

const stockMovementSchema = new mongoose.Schema(
  {
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem', required: true },
    itemSku: { type: String, required: true, trim: true },
    itemName: { type: String, required: true, trim: true },
    refCode: { type: String, required: true, trim: true },
    movementType: { type: String, enum: ['IN', 'OUT', 'ADJ'], required: true },
    qtyDelta: { type: Number, required: true },
    note: { type: String, default: '', trim: true },
    actorName: { type: String, default: 'System', trim: true },
  },
  { timestamps: true },
);

export default mongoose.model('StockMovement', stockMovementSchema);
