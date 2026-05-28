import crypto from 'crypto';
import axios from 'axios';
import dotenv from 'dotenv';
dotenv.config();

const PAYSTACK_SECRET = process.env.PAYSTACK_SECRET_KEY;
const PAYSTACK_BASE = 'https://api.paystack.co';

// Convert USD to NGN using live rate
export const getExchangeRate = async () => {
  try {
    const res = await axios.get(
      `https://v6.exchangerate-api.com/v6/${process.env.EXCHANGE_RATE_API_KEY}/latest/USD`
    );
    return res.data.conversion_rates?.NGN || 1580;
  } catch {
    // Fallback rate
    return 1580;
  }
};

export const convertUSDtoNGN = async (usdAmount) => {
  const rate = await getExchangeRate();
  return { amountNGN: Math.ceil(usdAmount * rate), rate };
};

// Initialize Paystack transaction
export const initializePayment = async ({ email, amountNGN, bookingRef, metadata }) => {
  const response = await axios.post(
    `${PAYSTACK_BASE}/transaction/initialize`,
    {
      email,
      amount: amountNGN * 100, // Paystack uses kobo
      reference: bookingRef,
      metadata: {
        ...metadata,
        custom_fields: [
          { display_name: 'Booking Ref', variable_name: 'booking_ref', value: bookingRef },
        ],
      },
      callback_url: `${process.env.FRONTEND_URL}/payment/callback`,
    },
    {
      headers: {
        Authorization: `Bearer ${PAYSTACK_SECRET}`,
        'Content-Type': 'application/json',
      },
    }
  );
  return response.data;
};

// Verify Paystack transaction
export const verifyPayment = async (reference) => {
  const response = await axios.get(
    `${PAYSTACK_BASE}/transaction/verify/${reference}`,
    {
      headers: { Authorization: `Bearer ${PAYSTACK_SECRET}` },
    }
  );
  return response.data;
};

// Verify webhook signature
export const verifyWebhookSignature = (payload, signature) => {
  const hash = crypto
    .createHmac('sha512', PAYSTACK_SECRET)
    .update(payload)
    .digest('hex');
  return hash === signature;
};

// Fraud detection scoring
export const calculateFraudScore = (paymentData, req) => {
  let score = 0;
  const flags = [];

  // Check for multiple failed attempts from same IP
  if (paymentData.ipMismatch) {
    score += 30;
    flags.push('IP_MISMATCH');
  }

  // Large amount check
  if (paymentData.amountNGN > 5000000) {
    score += 20;
    flags.push('LARGE_AMOUNT');
  }

  // Velocity check - multiple bookings in short time
  if (paymentData.recentBookingsCount > 3) {
    score += 25;
    flags.push('HIGH_VELOCITY');
  }

  // Email domain check
  const email = paymentData.email || '';
  const suspiciousDomains = ['temp-mail', 'throwam', 'mailinator', 'guerrillamail'];
  if (suspiciousDomains.some(d => email.includes(d))) {
    score += 40;
    flags.push('SUSPICIOUS_EMAIL');
  }

  return { score, flags };
};

// Format amount for display
export const formatNGN = (amount) => {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 0,
  }).format(amount);
};
