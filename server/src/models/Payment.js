import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema({
  groupId: { type: String, required: true, index: true },
  payerUid: { type: String, required: true, index: true },
  receiverUid: { type: String, required: true, index: true },
  amount: { type: Number, required: true, min: 0.01 },
  currency: { type: String, default: 'INR', enum: ['INR'] },
  status: { type: String, enum: ['awaiting_confirmation', 'confirmed', 'rejected', 'cancelled'], default: 'awaiting_confirmation', index: true },
  clientRequestId: { type: String, required: true },
  upiTransactionReference: { type: String, trim: true, maxlength: 100 },
  confirmedAt: Date,
}, { timestamps: true });

paymentSchema.index({ payerUid: 1, clientRequestId: 1 }, { unique: true });
export default mongoose.model('Payment', paymentSchema);
