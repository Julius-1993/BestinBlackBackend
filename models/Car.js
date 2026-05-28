import mongoose from 'mongoose';

const carSchema = new mongoose.Schema({
  name: { type: String, required: true },
  brand: { type: String, required: true },
  model: { type: String, required: true },
  year: Number,
  category: {
    type: String,
    enum: ['sedan', 'suv', 'van', 'luxury', 'bus'],
    required: true,
  },
  capacity: { type: Number, required: true },
  images: [String],
  features: [String],
  pricePerDay: { type: Number, required: true },
  pricePerTrip: { type: Number },
  currency: { type: String, default: 'NGN' },
  isAvailable: { type: Boolean, default: true },
  plateNumber: String,
  color: String,
  description: String,
}, { timestamps: true });

export default mongoose.model('Car', carSchema);
