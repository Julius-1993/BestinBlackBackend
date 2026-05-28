import express from 'express';
import Testimonial from '../models/Testimonial.js';
import Booking from '../models/Booking.js';
import { protect, adminOnly, optionalAuth } from '../middleware/auth.js';
import { sendReviewRequest } from '../utils/email.js';

const router = express.Router();

// Get public testimonials
router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const { serviceType, page = 1, limit = 10 } = req.query;
    const query = { isApproved: true, isPublic: true };
    if (serviceType) query.serviceType = serviceType;

    const testimonials = await Testimonial.find(query)
      .populate('user', 'firstName lastName')
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    const total = await Testimonial.countDocuments(query);
    res.json({ testimonials, total });
  } catch (err) {
    next(err);
  }
});

// Submit review
router.post('/', protect, async (req, res, next) => {
  try {
    const { bookingId, rating, title, comment } = req.body;

    const booking = await Booking.findOne({
      _id: bookingId,
      user: req.user._id,
      status: 'completed',
    });
    if (!booking) return res.status(400).json({ error: 'You can only review completed bookings' });
    if (booking.hasReview) return res.status(400).json({ error: 'You already reviewed this booking' });

    const testimonial = await Testimonial.create({
      user: req.user._id,
      booking: bookingId,
      serviceType: booking.serviceType,
      rating,
      title,
      comment,
    });

    booking.hasReview = true;
    await booking.save();

    res.status(201).json({ testimonial, message: 'Review submitted. It will be visible after approval.' });
  } catch (err) {
    next(err);
  }
});

// Admin: get all
router.get('/admin/all', protect, adminOnly, async (req, res, next) => {
  try {
    const testimonials = await Testimonial.find()
      .populate('user', 'firstName lastName email')
      .populate('booking', 'bookingRef serviceType')
      .sort({ createdAt: -1 });
    res.json({ testimonials });
  } catch (err) {
    next(err);
  }
});

// Mark helpful
router.post('/:id/helpful', optionalAuth, async (req, res, next) => {
  try {
    await Testimonial.findByIdAndUpdate(req.params.id, { $inc: { helpfulCount: 1 } });
    res.json({ message: 'Marked as helpful' });
  } catch (err) {
    next(err);
  }
});

export default router;
