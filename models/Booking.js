import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  serviceType: {
    type: String,
    required: true,
    enum: [
      'flight_booking',
      'airport_escort',
      'airport_transfer',
      'private_chauffeur',
      'hotel_arrangement',
      'cargo_dispatch',
      'hotel_booking',
      'full_itinerary',
    ],
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled', 'refunded'],
    default: 'pending',
  },
  bookingRef: { type: String, unique: true },

  // Flight details
  flightDetails: {
    origin: String,
    destination: String,
    departureDate: Date,
    returnDate: Date,
    passengers: Number,
    flightClass: { type: String, enum: ['economy', 'business', 'first'] },
    airline: String,
    flightNumber: String,
    ticketNumber: String,
  },

  // Escort details
  escortDetails: {
    type: { type: String, enum: ['escorted', 'unescorted'] },
    numberOfEscorts: Number,
    airport: String,
    date: Date,
  },

  // Transfer details
  transferDetails: {
    pickupLocation: String,
    dropoffLocation: String,
    date: Date,
    time: String,
    passengers: Number,
    selectedCar: { type: mongoose.Schema.Types.ObjectId, ref: 'Car' },
  },

  // Hotel details
  hotelDetails: {
    selectedHotel: { type: mongoose.Schema.Types.ObjectId, ref: 'Hotel' },
    checkIn: Date,
    checkOut: Date,
    rooms: Number,
    suites: Number,
    guestName: String,
    specialRequests: String,
  },

  // Cargo details
  cargoDetails: {
    pickupOption: { type: String, enum: ['rider_pickup', 'self_dropoff'] },
    pickupAddress: String,
    deliveryAddress: String,
    description: String,
    weight: Number,
    dimensions: String,
    fragile: Boolean,
  },

  // Chauffeur details
  chauffeurDetails: {
    purpose: String,
    startDate: Date,
    endDate: Date,
    selectedCar: { type: mongoose.Schema.Types.ObjectId, ref: 'Car' },
    destinations: [String],
  },

  // Payment
  payment: {
    amount: Number,
    currency: { type: String, enum: ['NGN', 'USD'], default: 'NGN' },
    amountNGN: Number,
    status: { type: String, enum: ['pending', 'paid', 'failed', 'refunded'], default: 'pending' },
    paystackRef: String,
    paystackTransId: String,
    paidAt: Date,
    exchangeRate: Number,
  },

  // Communication
  adminNotes: String,
  userNotes: String,
  statusHistory: [{
    status: String,
    note: String,
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    timestamp: { type: Date, default: Date.now },
  }],

  // Review
  hasReview: { type: Boolean, default: false },

}, { timestamps: true });

// Generate booking reference
bookingSchema.pre('save', async function (next) {
  if (!this.bookingRef) {
    const prefix = 'TNG';
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 5).toUpperCase();
    this.bookingRef = `${prefix}-${timestamp}-${random}`;
  }
  next();
});

export default mongoose.model('Booking', bookingSchema);
