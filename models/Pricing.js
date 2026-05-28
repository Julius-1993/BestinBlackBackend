import mongoose from 'mongoose';

// ─── Flight Routes ────────────────────────────────────────────────────────────
const flightRouteSchema = new mongoose.Schema({
  routeId:      { type: String, required: true, unique: true }, // e.g. 'NG-UK'
  origin:       { type: String, required: true },               // e.g. 'Nigeria'
  originCode:   String,                                         // e.g. 'LOS'
  destination:  { type: String, required: true },               // e.g. 'United Kingdom'
  destCode:     String,                                         // e.g. 'LHR'
  isActive:     { type: Boolean, default: true },
  isDomestic:   { type: Boolean, default: false },

  // Airline ticket costs per class (what admin pays airline)
  airlineCost: {
    economy:  { oneWay: Number, roundTrip: Number },
    business: { oneWay: Number, roundTrip: Number },
    first:    { oneWay: Number, roundTrip: Number },
  },

  // TravelNG booking assistance fee per class (added on top)
  assistanceFee: {
    economy:  { oneWay: Number, roundTrip: Number },
    business: { oneWay: Number, roundTrip: Number },
    first:    { oneWay: Number, roundTrip: Number },
  },

  currency: { type: String, enum: ['NGN', 'USD'], default: 'NGN' },
  notes:    String,
}, { timestamps: true });

// ─── Service Rates ────────────────────────────────────────────────────────────
const serviceRateSchema = new mongoose.Schema({
  // Cargo rates
  cargo: {
    ratePerKg:          { type: Number, default: 1500 },  // NGN per kg
    minimumWeight:      { type: Number, default: 0.5 },   // kg
    handlingFee:        { type: Number, default: 2000 },  // flat fee
    fragileMultiplier:  { type: Number, default: 1.5 },   // 1.5x for fragile
    currency:           { type: String, default: 'NGN' },
  },

  // Rider pickup for cargo (to airport or from airport)
  riderPickup: {
    ratePerMile:    { type: Number, default: 500 },  // NGN per mile
    ratePerKm:      { type: Number, default: 310 },  // NGN per km
    baseFare:       { type: Number, default: 2000 },
    useKm:          { type: Boolean, default: true }, // km vs miles
    currency:       { type: String, default: 'NGN' },
  },

  // Airport transfer / full itinerary (car rides)
  transfer: {
    ratePerMile:    { type: Number, default: 800 },
    ratePerKm:      { type: Number, default: 500 },
    baseFare:       { type: Number, default: 3000 },
    useKm:          { type: Boolean, default: true },
    currency:       { type: String, default: 'NGN' },
  },

  // Escort service
  escort: {
    flatRatePerEscort: { type: Number, default: 15000 }, // per escort flat
    ratePerMile:       { type: Number, default: 500 },
    ratePerKm:         { type: Number, default: 310 },
    baseFare:          { type: Number, default: 5000 },
    useKm:             { type: Boolean, default: true },
    currency:          { type: String, default: 'NGN' },
  },

  // Hotel arrangement assistance fee
  hotelArrangement: {
    assistanceFee: { type: Number, default: 5000 },
    currency:      { type: String, default: 'NGN' },
  },

  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

export const FlightRoute = mongoose.model('FlightRoute', flightRouteSchema);
export const ServiceRate = mongoose.model('ServiceRate', serviceRateSchema);
