import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
dotenv.config();

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  tls: { rejectUnauthorized: false },
});


const baseTemplate = (content) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>BinB</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Segoe UI', Arial, sans-serif;
      background: #1a1a1a;
      color: #1a1a1a;
    }
    /* ── Outer wrapper ── */
    .outer {
      background: #1a1a1a;
      padding: 40px 16px;
    }
    /* ── Card ── */
    .card {
      max-width: 600px;
      margin: 0 auto;
      background: #ffffff;
      border-radius: 14px;
      overflow: hidden;
      box-shadow: 0 8px 40px rgba(0,0,0,0.45);
    }
    /* ── Header: black → dark-red gradient ── */
    .header {
      background: linear-gradient(135deg, #0a0a0a 0%, #7f0000 60%, #c01818 100%);
      padding: 36px 32px;
      text-align: center;
    }
    .header-logo {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 6px;
    }
    .header-icon {
      width: 40px;
      height: 40px;
      background: rgba(255,255,255,0.15);
      border: 1px solid rgba(255,255,255,0.25);
      border-radius: 10px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
      line-height: 1;
    }
    .header h1 {
      color: #ffffff;
      font-size: 26px;
      font-weight: 700;
      letter-spacing: 0.5px;
    }
    .header h1 span { color: #e53535; }
    .header p {
      color: rgba(255,255,255,0.65);
      font-size: 13px;
      margin-top: 4px;
    }
    /* ── Body ── */
    .body {
      padding: 36px 32px;
      color: #1a1a1a;
      line-height: 1.65;
    }
    .body h2 {
      color: #7f0000;
      font-size: 20px;
      font-weight: 700;
      margin-bottom: 12px;
    }
    .body p { margin-bottom: 12px; color: #333; font-size: 15px; }
    /* ── CTA Button ── */
    .btn {
      display: inline-block;
      background: linear-gradient(135deg, #7f0000, #c01818);
      color: #ffffff !important;
      padding: 14px 32px;
      border-radius: 8px;
      text-decoration: none;
      font-weight: 700;
      font-size: 15px;
      margin: 16px 0;
      letter-spacing: 0.3px;
      box-shadow: 0 4px 14px rgba(127,0,0,0.35);
    }
    /* ── Status / Info box ── */
    .status-box {
      background: #fff5f5;
      border-left: 4px solid #7f0000;
      padding: 16px 20px;
      border-radius: 0 8px 8px 0;
      margin: 18px 0;
      font-size: 14px;
    }
    .status-box strong { color: #7f0000; }
    /* ── Detail rows ── */
    .detail-table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 14px; }
    .detail-table td { padding: 9px 0; border-bottom: 1px solid #f0f0f0; vertical-align: top; }
    .detail-table td:first-child { color: #666; font-weight: 600; width: 40%; }
    .detail-table td:last-child  { color: #1a1a1a; text-align: right; }
    /* ── Price highlight ── */
    .price-highlight {
      background: linear-gradient(135deg, #7f0000, #c01818);
      color: #fff;
      padding: 18px 24px;
      border-radius: 10px;
      margin: 20px 0;
      text-align: center;
    }
    .price-highlight .label { font-size: 12px; opacity: 0.8; text-transform: uppercase; letter-spacing: 1px; }
    .price-highlight .amount { font-size: 28px; font-weight: 800; margin-top: 4px; }
    /* ── Alert/warning strip ── */
    .alert-strip {
      background: #fff0f0;
      border: 1px solid #fca5a5;
      border-radius: 8px;
      padding: 12px 16px;
      font-size: 13px;
      color: #7f0000;
      margin: 14px 0;
    }
    /* ── Footer ── */
    .footer {
      background: #0a0a0a;
      padding: 26px 32px;
      text-align: center;
    }
    .footer p { color: rgba(255,255,255,0.45); font-size: 12px; margin-bottom: 6px; }
    .footer a { color: #e53535; text-decoration: none; }
    .footer a:hover { text-decoration: underline; }
    .footer .divider {
      border: none;
      border-top: 1px solid rgba(255,255,255,0.1);
      margin: 14px 0;
    }
    .social-row { display: flex; justify-content: center; gap: 16px; margin-top: 10px; }
    .social-row a {
      color: rgba(255,255,255,0.35);
      font-size: 11px;
      text-decoration: none;
    }
  </style>
</head>
<body>
  <div class="outer">
    <div class="card">
      <!-- HEADER -->
      <div class="header">
        <div class="header-logo">
          <h1>B<span style="background:#e53535;color:#fff;border-radius:50%;padding:2px 6px;margin:0 2px;">in</span>B</h1>
        </div>
        <p>TICKETING | AIRPORT PROTOCOL | CARGO LOGISTICS</p>
      </div>

      <!-- BODY -->
      <div class="body">
        ${content}
      </div>

      <!-- FOOTER -->
      <div class="footer">
        <p>Need help?
          <a href="mailto:${process.env.ADMIN_EMAIL}">${process.env.ADMIN_EMAIL}</a>
          &nbsp;|&nbsp;
          <a href="tel:${process.env.ADMIN_PHONE}">${process.env.ADMIN_PHONE}</a>
        </p>
        <hr class="divider" />
        <p>© ${new Date().getFullYear()} BinB. All rights reserved.</p>
        <p style="margin-top:4px;">Payments secured by Paystack 🔒</p>
      </div>
    </div>
  </div>
</body>
</html>
`;

/* ── Send helper ─────────────────────────────────────────────────────────── */
export const sendEmail = async ({ to, subject, html }) => {
  try {
    await transporter.sendMail({
      from: `"${process.env.FROM_NAME}" <${process.env.FROM_EMAIL}>`,
      to, subject, html,
    });
    console.log(`Email sent → ${to}`);
  } catch (err) {
    console.error('Email send error:', err.message);
    throw err;
  }
};

/* ── Verification ─────────────────────────────────────────────────────────── */
export const sendVerificationEmail = (email, firstName, token) => {
  const url = `${process.env.FRONTEND_URL}/verify-email?token=${token}`;
  return sendEmail({
    to: email,
    subject: 'Verify Your BinB Account',
    html: baseTemplate(`
      <h2>Welcome, ${firstName}!</h2>
      <p>Thank you for creating a BinB account. Please verify your email address to activate your account and start booking.</p>
      <div style="text-align:center;margin:28px 0;">
        <a href="${url}" class="btn">Verify My Email Address</a>
      </div>
      <div class="alert-strip">This verification link expires in <strong>24 hours</strong>. If you didn't create this account, you can safely ignore this email.</div>
    `),
  });
};

/* ── Password Reset ───────────────────────────────────────────────────────── */
export const sendPasswordResetEmail = (email, firstName, token) => {
  const url = `${process.env.FRONTEND_URL}/reset-password?token=${token}`;
  return sendEmail({
    to: email,
    subject: 'Reset Your BinB Password',
    html: baseTemplate(`
      <h2>Password Reset Request</h2>
      <p>Hi <strong>${firstName}</strong>, we received a request to reset the password for your BinB account.</p>
      <div style="text-align:center;margin:28px 0;">
        <a href="${url}" class="btn">Reset My Password</a>
      </div>
      <div class="alert-strip">This link expires in <strong>1 hour</strong>. If you didn't request a password reset, please ignore this email — your account is safe.</div>
    `),
  });
};

/* ── Booking Confirmation ─────────────────────────────────────────────────── */
export const sendBookingConfirmation = (email, firstName, booking) => {
  const serviceLabel = booking.serviceType?.replace(/_/g, ' ').toUpperCase();
  return sendEmail({
    to: email,
    subject: `Booking Received — ${booking.bookingRef}`,
    html: baseTemplate(`
      <h2>Booking Received! </h2>
      <p>Hi <strong>${firstName}</strong>, we've received your booking request and our team is reviewing it now.</p>
      <div class="status-box">
        <table class="detail-table" style="margin:0;">
          <tr><td>Booking Reference</td><td><strong>${booking.bookingRef}</strong></td></tr>
          <tr><td>Service</td><td>${serviceLabel}</td></tr>
          <tr><td>Status</td><td><strong style="color:#7f0000;">PENDING REVIEW</strong></td></tr>
        </table>
      </div>
      <p>Our team will contact you shortly to confirm the details and provide payment instructions if applicable.</p>
      <p>You can also track your booking status in your dashboard at any time.</p>
      <p style="font-size:13px;color:#888;">Questions? Email us at <a href="mailto:${process.env.ADMIN_EMAIL}" style="color:#7f0000;">${process.env.ADMIN_EMAIL}</a> or call <strong>${process.env.ADMIN_PHONE}</strong>.</p>
    `),
  });
};

/* ── Status Update ────────────────────────────────────────────────────────── */
export const sendStatusUpdateEmail = (email, firstName, booking, note) => {
  const STATUS_COLOR = {
    confirmed: '#16a34a', in_progress: '#d97706',
    completed: '#2563eb', cancelled: '#b91c1c',
  };
  const color  = STATUS_COLOR[booking.status] || '#7f0000';
  const label  = booking.status.replace(/_/g, ' ').toUpperCase();

  return sendEmail({
    to: email,
    subject: `Booking Update — ${booking.bookingRef}`,
    html: baseTemplate(`
      <h2>Your Booking Has Been Updated</h2>
      <p>Hi <strong>${firstName}</strong>, here's the latest update on your booking.</p>
      <div class="status-box">
        <table class="detail-table" style="margin:0;">
          <tr><td>Booking Ref</td><td><strong>${booking.bookingRef}</strong></td></tr>
          <tr><td>New Status</td><td><strong style="color:${color};">${label}</strong></td></tr>
          ${note ? `<tr><td>Message</td><td>${note}</td></tr>` : ''}
        </table>
      </div>
      <p>Log in to your dashboard to view full details and take any required action.</p>
    `),
  });
};

/* ── Payment Confirmation ─────────────────────────────────────────────────── */
export const sendPaymentConfirmation = (email, firstName, booking, amountNGN) => {
  return sendEmail({
    to: email,
    subject: `💳 Payment Confirmed — ${booking.bookingRef}`,
    html: baseTemplate(`
      <h2>Payment Successful! 🎉</h2>
      <p>Hi <strong>${firstName}</strong>, we've received your payment. Your booking is now confirmed.</p>
      <div class="price-highlight">
        <div class="label">Amount Paid</div>
        <div class="amount">₦${Number(amountNGN).toLocaleString('en-NG')}</div>
      </div>
      <div class="status-box">
        <table class="detail-table" style="margin:0;">
          <tr><td>Booking Ref</td><td><strong>${booking.bookingRef}</strong></td></tr>
          <tr><td>Service</td><td>${booking.serviceType?.replace(/_/g,' ').toUpperCase()}</td></tr>
          <tr><td>Status</td><td><strong style="color:#16a34a;">CONFIRMED ✓</strong></td></tr>
        </table>
      </div>
      <p>Our team will be in touch with next steps. You can track progress in your dashboard.</p>
    `),
  });
};

/* ── Admin: New Booking Alert ─────────────────────────────────────────────── */
export const sendAdminNewBooking = (adminEmail, booking, user) => {
  return sendEmail({
    to: adminEmail,
    subject: `New Booking — ${booking.bookingRef}`,
    html: baseTemplate(`
      <h2>New Booking Received</h2>
      <p>A new booking has been submitted and requires your attention.</p>
      <div class="status-box">
        <table class="detail-table" style="margin:0;">
          <tr><td>Booking Ref</td><td><strong>${booking.bookingRef}</strong></td></tr>
          <tr><td>Service</td><td>${booking.serviceType?.replace(/_/g,' ').toUpperCase()}</td></tr>
          <tr><td>Client</td><td><strong>${user.firstName} ${user.lastName}</strong></td></tr>
          <tr><td>Email</td><td><a href="mailto:${user.email}" style="color:#7f0000;">${user.email}</a></td></tr>
          <tr><td>Phone</td><td><a href="tel:${user.phone}" style="color:#7f0000;">${user.phone}</a></td></tr>
        </table>
      </div>
      <div style="text-align:center;margin:24px 0;">
        <a href="${process.env.FRONTEND_URL}/admin/bookings" class="btn">Open Admin Panel</a>
      </div>
    `),
  });
};

/* ── Review Request ───────────────────────────────────────────────────────── */
export const sendReviewRequest = (email, firstName, booking) => {
  const url = `${process.env.FRONTEND_URL}/review/${booking._id}`;
  return sendEmail({
    to: email,
    subject: `How was your experience? — ${booking.bookingRef}`,
    html: baseTemplate(`
      <h2>We'd Love Your Feedback!</h2>
      <p>Hi <strong>${firstName}</strong>, your booking <strong>${booking.bookingRef}</strong> has been completed. We hope everything went smoothly!</p>
      <p>Please take 2 minutes to rate your experience — your feedback helps other travelers and helps us serve you better.</p>
      <div style="text-align:center;margin:28px 0;">
        <a href="${url}" class="btn">Leave My Review</a>
      </div>
      <p style="font-size:13px;color:#888;">Reviews are moderated before appearing publicly. Thank you for choosing BinB.</p>
    `),
  });
};
