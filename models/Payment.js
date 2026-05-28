import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema({
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  paystackRef: { type: String, unique: true, required: true },
  paystackTransId: String,
  amountNGN: { type: Number, required: true },
  amountOriginal: Number,
  currencyOriginal: { type: String, default: 'NGN' },
  exchangeRate: Number,
  status: { type: String, enum: ['pending', 'success', 'failed', 'refunded'], default: 'pending' },
  channel: String,
  ipAddress: String,
  metadata: mongoose.Schema.Types.Mixed,
  webhookData: mongoose.Schema.Types.Mixed,
  refundReason: String,
  refundedAt: Date,
  fraudScore: { type: Number, default: 0 },
  fraudFlags: [String],
}, { timestamps: true });

export default mongoose.model('Payment', paymentSchema);
