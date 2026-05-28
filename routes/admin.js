import express from 'express';
import User from '../models/User.js';
import Booking from '../models/Booking.js';
import Payment from '../models/Payment.js';
import Testimonial from '../models/Testimonial.js';
import { protect, adminOnly } from '../middleware/auth.js';
import { sendEmail } from '../utils/email.js';

const router = express.Router();
router.use(protect, adminOnly);

// Dashboard stats
router.get('/stats', async (req, res, next) => {
  try {
    const [
      totalUsers, totalBookings, totalPayments,
      pendingBookings, completedBookings,
      revenueData,
    ] = await Promise.all([
      User.countDocuments({ role: 'user' }),
      Booking.countDocuments(),
      Payment.countDocuments({ status: 'success' }),
      Booking.countDocuments({ status: 'pending' }),
      Booking.countDocuments({ status: 'completed' }),
      Payment.aggregate([
        { $match: { status: 'success' } },
        { $group: { _id: null, total: { $sum: '$amountNGN' } } },
      ]),
    ]);

    const totalRevenue = revenueData[0]?.total || 0;

    res.json({
      totalUsers,
      totalBookings,
      totalPayments,
      pendingBookings,
      completedBookings,
      totalRevenue,
    });
  } catch (err) {
    next(err);
  }
});

// Get all users
router.get('/users', async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search } = req.query;
    const query = search
      ? { $or: [
          { email: { $regex: search, $options: 'i' } },
          { firstName: { $regex: search, $options: 'i' } },
          { lastName: { $regex: search, $options: 'i' } },
        ]}
      : {};

    const users = await User.find(query)
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    const total = await User.countDocuments(query);
    res.json({ users, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    next(err);
  }
});

// Toggle user active
router.patch('/users/:id/toggle', async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    user.isActive = !user.isActive;
    await user.save();
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

// Get all bookings
router.get('/bookings', async (req, res, next) => {
  try {
    const { page = 1, limit = 20, status, serviceType } = req.query;
    const query = {};
    if (status) query.status = status;
    if (serviceType) query.serviceType = serviceType;

    const bookings = await Booking.find(query)
      .populate('user', 'firstName lastName email phone')
      .populate('transferDetails.selectedCar', 'name brand')
      .populate('hotelDetails.selectedHotel', 'name location')
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    const total = await Booking.countDocuments(query);
    res.json({ bookings, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    next(err);
  }
});

// Get all payments
router.get('/payments', async (req, res, next) => {
  try {
    const payments = await Payment.find()
      .populate('user', 'firstName lastName email')
      .populate('booking', 'bookingRef serviceType')
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ payments });
  } catch (err) {
    next(err);
  }
});

// Send message to user
router.post('/message', async (req, res, next) => {
  try {
    const { userId, subject, message } = req.body;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    await sendEmail({ to: user.email, subject, html: `<p>${message}</p>` });
    res.json({ message: 'Email sent to user' });
  } catch (err) {
    next(err);
  }
});

// Approve/reject testimonial
router.patch('/testimonials/:id', async (req, res, next) => {
  try {
    const { isApproved, adminResponse } = req.body;
    const t = await Testimonial.findByIdAndUpdate(
      req.params.id,
      { isApproved, adminResponse },
      { new: true }
    );
    res.json({ testimonial: t });
  } catch (err) {
    next(err);
  }
});

export default router;
