import express from 'express';
import Booking from '../models/Booking.js';
import Payment from '../models/Payment.js';
import { protect, adminOnly } from '../middleware/auth.js';
import {
  sendBookingConfirmation,
  sendAdminNewBooking,
  sendStatusUpdateEmail,
} from '../utils/email.js';
import dotenv from 'dotenv';
dotenv.config();

const router = express.Router();

// Create booking
router.post('/', protect, async (req, res, next) => {
  try {
    const booking = await Booking.create({ ...req.body, user: req.user._id });
    await booking.populate('user', 'firstName lastName email phone');

    // Send confirmation emails
    await sendBookingConfirmation(req.user.email, req.user.firstName, booking);
    await sendAdminNewBooking(process.env.ADMIN_EMAIL, booking, req.user);

    res.status(201).json({ booking });
  } catch (err) {
    next(err);
  }
});

// Get my bookings
router.get('/my', protect, async (req, res, next) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .populate('transferDetails.selectedCar')
      .populate('hotelDetails.selectedHotel')
      .populate('chauffeurDetails.selectedCar')
      .sort({ createdAt: -1 });
    res.json({ bookings });
  } catch (err) {
    next(err);
  }
});

// Get single booking
router.get('/:id', protect, async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('user', 'firstName lastName email phone')
      .populate('transferDetails.selectedCar')
      .populate('hotelDetails.selectedHotel')
      .populate('chauffeurDetails.selectedCar');
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    if (
      booking.user._id.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({ error: 'Access denied' });
    }
    res.json({ booking });
  } catch (err) {
    next(err);
  }
});

// Update booking status (admin)
router.patch('/:id/status', protect, adminOnly, async (req, res, next) => {
  try {
    const { status, note } = req.body;
    const booking = await Booking.findById(req.params.id).populate('user');
    if (!booking) return res.status(404).json({ error: 'Booking not found' });

    booking.statusHistory.push({ status, note, updatedBy: req.user._id });
    booking.status = status;
    if (note) booking.adminNotes = note;
    await booking.save();

    // Send email update
    await sendStatusUpdateEmail(
      booking.user.email,
      booking.user.firstName,
      booking,
      note
    );

    res.json({ booking });
  } catch (err) {
    next(err);
  }
});

// Cancel booking (user)
router.patch('/:id/cancel', protect, async (req, res, next) => {
  try {
    const booking = await Booking.findOne({ _id: req.params.id, user: req.user._id });
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    if (['completed', 'cancelled'].includes(booking.status)) {
      return res.status(400).json({ error: 'Cannot cancel this booking' });
    }
    booking.status = 'cancelled';
    booking.statusHistory.push({ status: 'cancelled', note: req.body.reason || 'Cancelled by user', updatedBy: req.user._id });
    await booking.save();
    res.json({ booking });
  } catch (err) {
    next(err);
  }
});

export default router;
