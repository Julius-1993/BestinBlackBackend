import express from 'express';
import Car from '../models/Car.js';
import { protect, adminOnly } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import path from 'path';

const router = express.Router();

// Get all available cars (public)
router.get('/', async (req, res, next) => {
  try {
    const { category } = req.query;
    const query = { isAvailable: true };
    if (category) query.category = category;
    const cars = await Car.find(query).sort({ pricePerDay: 1 });
    res.json({ cars });
  } catch (err) {
    next(err);
  }
});

// Get single car
router.get('/:id', async (req, res, next) => {
  try {
    const car = await Car.findById(req.params.id);
    if (!car) return res.status(404).json({ error: 'Car not found' });
    res.json({ car });
  } catch (err) {
    next(err);
  }
});

// Create car (admin)
router.post('/', protect, adminOnly, upload.array('carImages', 5), async (req, res, next) => {
  try {
    const images = req.files?.map(f => `/uploads/cars/${path.basename(f.path)}`) || [];
    const car = await Car.create({ ...req.body, images });
    res.status(201).json({ car });
  } catch (err) {
    next(err);
  }
});

// Update car (admin)
router.put('/:id', protect, adminOnly, upload.array('carImages', 5), async (req, res, next) => {
  try {
    const updates = { ...req.body };
    if (req.files?.length) {
      updates.images = req.files.map(f => `/uploads/cars/${path.basename(f.path)}`);
    }
    const car = await Car.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (!car) return res.status(404).json({ error: 'Car not found' });
    res.json({ car });
  } catch (err) {
    next(err);
  }
});

// Toggle availability (admin)
router.patch('/:id/toggle', protect, adminOnly, async (req, res, next) => {
  try {
    const car = await Car.findById(req.params.id);
    if (!car) return res.status(404).json({ error: 'Car not found' });
    car.isAvailable = !car.isAvailable;
    await car.save();
    res.json({ car });
  } catch (err) {
    next(err);
  }
});

// Delete car (admin)
router.delete('/:id', protect, adminOnly, async (req, res, next) => {
  try {
    await Car.findByIdAndDelete(req.params.id);
    res.json({ message: 'Car deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
