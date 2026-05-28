import mongoose from 'mongoose';

const hotelSchema = new mongoose.Schema({
  name: { type: String, required: true },
  location: { type: String, required: true },
  city: { type: String, required: true },
  state: String,
  country: { type: String, default: 'Nigeria' },
  images: [String],
  description: String,
  amenities: [String],
  rating: { type: Number, min: 1, max: 5, default: 3 },
  pricePerNight: { type: Number, required: true },
  suitePricePerNight: Number,
  currency: { type: String, default: 'NGN' },
  isAvailable: { type: Boolean, default: true },
  nearAirport: { type: Boolean, default: false },
  airportDistance: String,
  contactPhone: String,
  contactEmail: String,
  website: String,
  roomTypes: [{
    type: { type: String },
    price: Number,
    capacity: Number,
  }],
}, { timestamps: true });

export default mongoose.model('Hotel', hotelSchema);
