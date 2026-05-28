import express from 'express';
import { FlightRoute, ServiceRate } from '../models/Pricing.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();


router.get('/routes', async (req, res, next) => {
  try {
    const { domestic } = req.query;
    const query = { isActive: true };
    if (domestic === 'true')  query.isDomestic = true;
    if (domestic === 'false') query.isDomestic = false;
    const routes = await FlightRoute.find(query).sort({ origin: 1, destination: 1 });
    res.json({ routes });
  } catch (err) { next(err); }
});

// PUBLIC: get service rates (needed by booking calculator)
router.get('/rates', async (req, res, next) => {
  try {
    let rates = await ServiceRate.findOne().sort({ updatedAt: -1 });
    if (!rates) rates = await ServiceRate.create({}); // seed defaults
    res.json({ rates });
  } catch (err) { next(err); }
});

// PUBLIC: calculate flight price
router.post('/calculate/flight', async (req, res, next) => {
  try {
    const { routeId, flightClass, tripType, passengers } = req.body;
    const route = await FlightRoute.findOne({ routeId, isActive: true });
    if (!route) return res.status(404).json({ error: 'Route not available' });

    const cls   = flightClass || 'economy';
    const trip  = tripType    || 'oneWay';
    const pax   = parseInt(passengers) || 1;

    const airline    = route.airlineCost?.[cls]?.[trip];
    const assistance = route.assistanceFee?.[cls]?.[trip];

    if (!airline || !assistance) {
      return res.status(400).json({ error: 'Pricing not set for this route/class/trip type' });
    }

    const perPassenger  = airline + assistance;
    const total         = perPassenger * pax;
    const totalAirline  = airline    * pax;
    const totalFee      = assistance * pax;

    res.json({
      route: { origin: route.origin, destination: route.destination },
      flightClass: cls, tripType: trip, passengers: pax,
      perPassenger: { airline, assistance, total: perPassenger },
      totals: { airline: totalAirline, assistance: totalFee, total },
      currency: route.currency,
    });
  } catch (err) { next(err); }
});

// PUBLIC: calculate cargo price
router.post('/calculate/cargo', async (req, res, next) => {
  try {
    const { weightKg, fragile, pickupDistanceKm } = req.body;
    const rates = await ServiceRate.findOne().sort({ updatedAt: -1 });
    if (!rates) return res.status(500).json({ error: 'Rates not configured' });

    const kg       = parseFloat(weightKg) || 0;
    const isFragile = fragile === true || fragile === 'true';
    const distKm   = parseFloat(pickupDistanceKm) || 0;

    if (kg < (rates.cargo.minimumWeight || 0.5)) {
      return res.status(400).json({ error: `Minimum weight is ${rates.cargo.minimumWeight} kg` });
    }

    let cargoCharge = kg * rates.cargo.ratePerKg;
    if (isFragile) cargoCharge *= (rates.cargo.fragileMultiplier || 1.5);
    const handling  = rates.cargo.handlingFee || 0;

    // Rider pickup distance charge
    const distRate  = rates.riderPickup.useKm ? rates.riderPickup.ratePerKm : rates.riderPickup.ratePerMile;
    const pickupCharge = distKm > 0
      ? (rates.riderPickup.baseFare + distKm * distRate)
      : 0;

    const total = cargoCharge + handling + pickupCharge;

    res.json({
      weightKg: kg, fragile: isFragile, pickupDistanceKm: distKm,
      breakdown: {
        cargoCharge:   Math.ceil(cargoCharge),
        handlingFee:   handling,
        pickupCharge:  Math.ceil(pickupCharge),
        total:         Math.ceil(total),
      },
      rateUsed: { perKg: rates.cargo.ratePerKg, fragileMultiplier: rates.cargo.fragileMultiplier },
      currency: rates.cargo.currency,
    });
  } catch (err) { next(err); }
});

// PUBLIC: calculate transfer / full itinerary price
router.post('/calculate/transfer', async (req, res, next) => {
  try {
    const { distanceKm, distanceMiles } = req.body;
    const rates = await ServiceRate.findOne().sort({ updatedAt: -1 });
    if (!rates) return res.status(500).json({ error: 'Rates not configured' });

    const r    = rates.transfer;
    const dist = r.useKm ? (parseFloat(distanceKm) || 0) : (parseFloat(distanceMiles) || 0);
    const rate = r.useKm ? r.ratePerKm : r.ratePerMile;
    const unit = r.useKm ? 'km' : 'miles';

    const total = r.baseFare + (dist * rate);

    res.json({
      distance: dist, unit,
      breakdown: { baseFare: r.baseFare, distanceCharge: Math.ceil(dist * rate), total: Math.ceil(total) },
      rateUsed: { baseFare: r.baseFare, ratePerUnit: rate, unit },
      currency: r.currency,
    });
  } catch (err) { next(err); }
});

// PUBLIC: calculate escort price
router.post('/calculate/escort', async (req, res, next) => {
  try {
    const { numberOfEscorts, distanceKm, distanceMiles } = req.body;
    const rates = await ServiceRate.findOne().sort({ updatedAt: -1 });
    if (!rates) return res.status(500).json({ error: 'Rates not configured' });

    const r       = rates.escort;
    const escorts = parseInt(numberOfEscorts) || 1;
    const dist    = r.useKm ? (parseFloat(distanceKm) || 0) : (parseFloat(distanceMiles) || 0);
    const rate    = r.useKm ? r.ratePerKm : r.ratePerMile;
    const unit    = r.useKm ? 'km' : 'miles';

    const flatPerEscort   = r.flatRatePerEscort || 0;
    const distanceCharge  = r.baseFare + (dist * rate);
    const total           = (flatPerEscort * escorts) + distanceCharge;

    res.json({
      escorts, distance: dist, unit,
      breakdown: {
        escortFlat: flatPerEscort * escorts,
        baseFare: r.baseFare,
        distanceCharge: Math.ceil(dist * rate),
        total: Math.ceil(total),
      },
      rateUsed: { flatRatePerEscort: flatPerEscort, ratePerUnit: rate, unit },
      currency: r.currency,
    });
  } catch (err) { next(err); }
});

// ─────────────────────────────────────────────────────────────
// ADMIN routes
// ─────────────────────────────────────────────────────────────

// Get all routes (admin - includes inactive)
router.get('/admin/routes', protect, adminOnly, async (req, res, next) => {
  try {
    const routes = await FlightRoute.find().sort({ origin: 1 });
    res.json({ routes });
  } catch (err) { next(err); }
});

// Create route
router.post('/admin/routes', protect, adminOnly, async (req, res, next) => {
  try {
    const route = await FlightRoute.create(req.body);
    res.status(201).json({ route });
  } catch (err) { next(err); }
});

// Update route
router.put('/admin/routes/:id', protect, adminOnly, async (req, res, next) => {
  try {
    const route = await FlightRoute.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!route) return res.status(404).json({ error: 'Route not found' });
    res.json({ route });
  } catch (err) { next(err); }
});

// Delete route
router.delete('/admin/routes/:id', protect, adminOnly, async (req, res, next) => {
  try {
    await FlightRoute.findByIdAndDelete(req.params.id);
    res.json({ message: 'Route deleted' });
  } catch (err) { next(err); }
});

// Toggle route active
router.patch('/admin/routes/:id/toggle', protect, adminOnly, async (req, res, next) => {
  try {
    const route = await FlightRoute.findById(req.params.id);
    if (!route) return res.status(404).json({ error: 'Route not found' });
    route.isActive = !route.isActive;
    await route.save();
    res.json({ route });
  } catch (err) { next(err); }
});

// Update service rates (cargo, rider, transfer, escort)
router.put('/admin/rates', protect, adminOnly, async (req, res, next) => {
  try {
    let rates = await ServiceRate.findOne().sort({ updatedAt: -1 });
    if (!rates) {
      rates = await ServiceRate.create({ ...req.body, updatedBy: req.user._id });
    } else {
      Object.assign(rates, req.body);
      rates.updatedBy = req.user._id;
      await rates.save();
    }
    res.json({ rates });
  } catch (err) { next(err); }
});

export default router;
