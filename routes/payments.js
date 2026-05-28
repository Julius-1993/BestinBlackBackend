import express from 'express';
import Booking from '../models/Booking.js';
import Payment from '../models/Payment.js';
import { protect } from '../middleware/auth.js';
import {
  initializePayment,
  verifyPayment,
  verifyWebhookSignature,
  convertUSDtoNGN,
  calculateFraudScore,
} from '../utils/payment.js';
import { sendPaymentConfirmation } from '../utils/email.js';

const router = express.Router();

// Get exchange rate
router.get('/exchange-rate', async (req, res, next) => {
  try {
    const { convertUSDtoNGN: conv } = await import('../utils/payment.js');
    const { rate } = await conv(1);
    res.json({ rate, from: 'USD', to: 'NGN' });
  } catch (err) {
    next(err);
  }
});

// Initialize payment
router.post('/initialize', protect, async (req, res, next) => {
  try {
    const { bookingId, currency } = req.body;
    const booking = await Booking.findOne({ _id: bookingId, user: req.user._id });
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    if (booking.payment?.status === 'paid') {
      return res.status(400).json({ error: 'Booking already paid' });
    }

    let amountNGN = booking.payment?.amountNGN || booking.payment?.amount;
    let exchangeRate = 1;

    if (currency === 'USD' && booking.payment?.currency === 'USD') {
      const conv = await convertUSDtoNGN(booking.payment.amount);
      amountNGN = conv.amountNGN;
      exchangeRate = conv.rate;
    }

    if (!amountNGN) return res.status(400).json({ error: 'Payment amount not set' });

    // Fraud check
    const recentBookings = await Booking.countDocuments({
      user: req.user._id,
      createdAt: { $gte: new Date(Date.now() - 60 * 60 * 1000) },
    });

    const { score, flags } = calculateFraudScore({
      email: req.user.email,
      amountNGN,
      recentBookingsCount: recentBookings,
    });

    if (score >= 70) {
      return res.status(403).json({ error: 'Transaction flagged for review. Contact support.' });
    }

    const paystackRef = `${booking.bookingRef}-${Date.now()}`;
    const paystackRes = await initializePayment({
      email: req.user.email,
      amountNGN,
      bookingRef: paystackRef,
      metadata: {
        bookingId: booking._id.toString(),
        userId: req.user._id.toString(),
        serviceType: booking.serviceType,
      },
    });

    // Create payment record
    const payment = await Payment.create({
      booking: booking._id,
      user: req.user._id,
      paystackRef,
      amountNGN,
      amountOriginal: booking.payment?.amount,
      currencyOriginal: currency || booking.payment?.currency || 'NGN',
      exchangeRate,
      fraudScore: score,
      fraudFlags: flags,
      ipAddress: req.ip,
    });

    // Update booking payment ref
    booking.payment.paystackRef = paystackRef;
    booking.payment.exchangeRate = exchangeRate;
    await booking.save();

    res.json({
      authorizationUrl: paystackRes.data.authorization_url,
      reference: paystackRef,
      amountNGN,
    });
  } catch (err) {
    next(err);
  }
});

// Verify payment
router.get('/verify/:reference', protect, async (req, res, next) => {
  try {
    const { reference } = req.params;
    const paystackRes = await verifyPayment(reference);

    if (paystackRes.data.status !== 'success') {
      return res.status(400).json({ error: 'Payment not successful' });
    }

    const payment = await Payment.findOne({ paystackRef: reference });
    if (!payment) return res.status(404).json({ error: 'Payment record not found' });

    if (payment.status === 'success') {
      return res.json({ message: 'Already verified', payment });
    }

    payment.status = 'success';
    payment.paystackTransId = paystackRes.data.id?.toString();
    payment.channel = paystackRes.data.channel;
    payment.webhookData = paystackRes.data;
    await payment.save();

    const booking = await Booking.findById(payment.booking).populate('user');
    booking.payment.status = 'paid';
    booking.payment.paidAt = new Date();
    booking.payment.paystackTransId = payment.paystackTransId;
    if (booking.status === 'pending') booking.status = 'confirmed';
    booking.statusHistory.push({ status: 'confirmed', note: 'Payment received' });
    await booking.save();

    await sendPaymentConfirmation(
      booking.user.email,
      booking.user.firstName,
      booking,
      payment.amountNGN
    );

    res.json({ message: 'Payment verified', booking, payment });
  } catch (err) {
    next(err);
  }
});

// Paystack webhook
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res, next) => {
  try {
    const signature = req.headers['x-paystack-signature'];
    const isValid = verifyWebhookSignature(req.body, signature);
    if (!isValid) return res.status(401).json({ error: 'Invalid signature' });

    const event = JSON.parse(req.body);

    if (event.event === 'charge.success') {
      const { reference } = event.data;
      const payment = await Payment.findOne({ paystackRef: reference });
      if (payment && payment.status !== 'success') {
        payment.status = 'success';
        payment.webhookData = event.data;
        await payment.save();

        const booking = await Booking.findById(payment.booking);
        if (booking) {
          booking.payment.status = 'paid';
          booking.payment.paidAt = new Date();
          if (booking.status === 'pending') booking.status = 'confirmed';
          await booking.save();
        }
      }
    }

    res.sendStatus(200);
  } catch (err) {
    next(err);
  }
});

export default router;
