import express from 'express';
import { FlightRoute, ServiceRate } from '../models/Pricing.js';

const router = express.Router();

const SERVICE_META = [
  {
    id: 'flight_booking',
    name: 'Flight Booking & Reservations',
    category: 'flight',
    description: 'Book flights with confidence and get hands-on support from takeoff to landing. We find the best fares and handle the entire booking process for you.',
    icon: '✈️',
    features: ['Economy, Business & First Class', 'One-way & Round Trips', 'Domestic & International', 'Booking assistance included'],
    pricingType: 'route_based',
  },
  {
    id: 'airport_escort',
    name: 'Airport Escort Service',
    category: 'flight',
    description: 'Escorted or unescorted support through check-in, security, and boarding. We walk you through every step.',
    icon: '🛂',
    features: ['Check-in assistance', 'Security guidance', 'Boarding support', 'Priced per escort + distance'],
    pricingType: 'escort_based',
  },
  {
    id: 'airport_transfer',
    name: 'Airport Transfers',
    category: 'flight',
    description: 'Private ride from your home to the airport, or from the airport directly to your destination.',
    icon: '🚗',
    features: ['Door-to-door pickup', 'Professional drivers', 'All vehicle types', 'Priced by distance'],
    pricingType: 'distance_based',
  },
  {
    id: 'private_chauffeur',
    name: 'Private Chauffeur Service',
    category: 'ground',
    description: 'Reliable cars and professional drivers for city tours, business meetings, and intercity travel.',
    icon: '🚙',
    features: ['City & intercity travel', 'Business meetings', 'Flexible scheduling', 'Priced by distance'],
    pricingType: 'distance_based',
  },
  {
    id: 'hotel_arrangement',
    name: 'Hotel Arrangements',
    category: 'ground',
    description: "Tell us your preferences and stay duration. We'll secure comfortable, well-rated hotels that match your budget.",
    icon: '🏨',
    features: ['Curated hotel options', 'Budget matching', 'Availability check', 'Flat arrangement fee'],
    pricingType: 'flat_fee',
  },
  {
    id: 'full_itinerary',
    name: 'Full Itinerary Support',
    category: 'ground',
    description: 'From airport pickup to daily movement — flights, hotels, and transfers all handled for you.',
    icon: '🗺️',
    features: ['Airport pickup included', 'Hotel booking', 'Daily transfers', 'Priced by distance + services'],
    pricingType: 'distance_based',
  },
  {
    id: 'cargo_dispatch',
    name: 'Cargo & Dispatch Services',
    category: 'cargo',
    description: 'Send and receive shipments without the hassle. Rider pickup or self drop-off at the airport.',
    icon: '📦',
    features: ['Rider pickup available', 'Self drop-off option', 'Fragile item handling', 'Priced per kg'],
    pricingType: 'weight_based',
  },
  {
    id: 'hotel_booking',
    name: 'Hotel Bookings',
    category: 'hotel',
    description: 'Book at trusted hotels across Nigeria including Legend Hotel and others near or far from the airport.',
    icon: '🏩',
    features: ['Legend Hotel & others', 'Near-airport options', 'Suite & standard rooms', 'Custom preferences'],
    pricingType: 'per_night',
  },
];

// GET /api/services — enriched with live admin pricing
router.get('/', async (req, res, next) => {
  try {
    const [routes, rates] = await Promise.all([
      FlightRoute.find({ isActive: true })
        .select('routeId origin destination originCode destCode airlineCost assistanceFee isDomestic currency')
        .lean(),
      ServiceRate.findOne().sort({ updatedAt: -1 }).lean(),
    ]);

    const services = SERVICE_META.map(svc => {
      let pricingInfo = null;

      switch (svc.pricingType) {
        case 'route_based': {
          let lowestTotal = null;
          routes.forEach(r => {
            const airline    = r.airlineCost?.economy?.oneWay;
            const assistance = r.assistanceFee?.economy?.oneWay;
            if (airline && assistance) {
              const total = airline + assistance;
              if (!lowestTotal || total < lowestTotal) lowestTotal = total;
            }
          });
          pricingInfo = {
            type: 'route_based',
            label: routes.length > 0
              ? (lowestTotal ? `From ₦${lowestTotal.toLocaleString()}` : 'Price varies by route')
              : 'Routes being configured',
            sub: 'Per passenger · Economy one-way',
            routeCount: routes.length,
            hasRoutes: routes.length > 0,
            hasRates: routes.length > 0 && !!lowestTotal,
          };
          break;
        }
        case 'escort_based': {
          const flat   = rates?.escort?.flatRatePerEscort;
          const rateKm = rates?.escort?.ratePerKm;
          pricingInfo = {
            type: 'escort_based',
            label: flat ? `₦${flat.toLocaleString()} per escort` : 'Price set by admin',
            sub:   rateKm ? `+ ₦${rateKm.toLocaleString()}/km distance` : '+ distance charge',
            hasRates: !!flat,
          };
          break;
        }
        case 'distance_based': {
          const base   = rates?.transfer?.baseFare;
          const rateKm = rates?.transfer?.ratePerKm;
          pricingInfo = {
            type: 'distance_based',
            label: base ? `₦${base.toLocaleString()} base fare` : 'Price set by admin',
            sub:   rateKm ? `+ ₦${rateKm.toLocaleString()}/km` : '+ distance charge',
            hasRates: !!base,
          };
          break;
        }
        case 'weight_based': {
          const perKg = rates?.cargo?.ratePerKg;
          pricingInfo = {
            type: 'weight_based',
            label: perKg ? `₦${perKg.toLocaleString()} per kg` : 'Price set by admin',
            sub:   rates?.cargo?.handlingFee ? `+ ₦${rates.cargo.handlingFee.toLocaleString()} handling` : '+ handling fee',
            hasRates: !!perKg,
          };
          break;
        }
        case 'flat_fee': {
          const fee = rates?.hotelArrangement?.assistanceFee;
          pricingInfo = {
            type: 'flat_fee',
            label: fee ? `₦${fee.toLocaleString()} flat fee` : 'Price set by admin',
            sub:   'Arrangement & coordination fee',
            hasRates: !!fee,
          };
          break;
        }
        case 'per_night': {
          pricingInfo = {
            type: 'per_night',
            label: 'Price varies by hotel',
            sub:   'Select hotel to see nightly rate',
            hasRates: true,
          };
          break;
        }
      }
      return { ...svc, pricingInfo };
    });

    res.json({ services });
  } catch (err) {
    next(err);
  }
});

// GET /api/services/:id
router.get('/:id', async (req, res, next) => {
  try {
    const meta = SERVICE_META.find(s => s.id === req.params.id);
    if (!meta) return res.status(404).json({ error: 'Service not found' });
    const [routes, rates] = await Promise.all([
      FlightRoute.find({ isActive: true }).lean(),
      ServiceRate.findOne().sort({ updatedAt: -1 }).lean(),
    ]);
    res.json({ service: meta, routes, rates });
  } catch (err) {
    next(err);
  }
});

export default router;
