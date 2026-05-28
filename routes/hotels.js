import express from 'express';
import Hotel from '../models/Hotel.js';
import { protect, adminOnly } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import path from 'path';

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const { city, nearAirport } = req.query;
    const query = { isAvailable: true };
    if (city) query.city = { $regex: city, $options: 'i' };
    if (nearAirport === 'true') query.nearAirport = true;
    const hotels = await Hotel.find(query).sort({ rating: -1 });
    res.json({ hotels });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const hotel = await Hotel.findById(req.params.id);
    if (!hotel) return res.status(404).json({ error: 'Hotel not found' });
    res.json({ hotel });
  } catch (err) {
    next(err);
  }
});

router.post('/', protect, adminOnly, upload.array('hotelImages', 8), async (req, res, next) => {
  try {
    const images = req.files?.map(f => `/uploads/hotels/${path.basename(f.path)}`) || [];
    const hotel = await Hotel.create({ ...req.body, images });
    res.status(201).json({ hotel });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', protect, adminOnly, upload.array('hotelImages', 8), async (req, res, next) => {
  try {
    const updates = { ...req.body };
    if (req.files?.length) {
      updates.images = req.files.map(f => `/uploads/hotels/${path.basename(f.path)}`);
    }
    const hotel = await Hotel.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (!hotel) return res.status(404).json({ error: 'Hotel not found' });
    res.json({ hotel });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', protect, adminOnly, async (req, res, next) => {
  try {
    await Hotel.findByIdAndDelete(req.params.id);
    res.json({ message: 'Hotel deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
