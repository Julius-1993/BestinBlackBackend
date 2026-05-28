import mongoose from 'mongoose';

const testimonialSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
  serviceType: { type: String, required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  title: { type: String, required: true, maxlength: 100 },
  comment: { type: String, required: true, maxlength: 1000 },
  isApproved: { type: Boolean, default: false },
  isPublic: { type: Boolean, default: true },
  helpfulCount: { type: Number, default: 0 },
  adminResponse: String,
}, { timestamps: true });

export default mongoose.model('Testimonial', testimonialSchema);
