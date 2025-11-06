const express = require('express');
const router = express.Router();
const BookingRental = require('../models/BookingRental');
const Rental = require('../models/Rental');
const jwt = require('jsonwebtoken');

// inline token verifier (reuse pattern from cartRoutes)
const SECRET_KEY = process.env.JWT_SECRET || 'weddingAura';
function verifyToken(req, res, next) {
  try {
    const authHeader = req.headers['authorization'] || req.headers['Authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) return res.status(401).json({ error: 'Authorization token missing' });
    const token = authHeader.split(' ')[1];
    const payload = jwt.verify(token, SECRET_KEY);
    req.userId = payload.id;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// count words robustly (try Unicode letters first, fallback to whitespace tokens that contain letters/digits)
function countWords(str) {
  if (!str) return 0;
  try {
    const m = str.match(/\p{L}+/gu);
    if (m && m.length) return m.length;
  } catch (e) {
    // ignore if environment doesn't support Unicode property escapes
  }
  const tokens = String(str).trim().split(/\s+/).filter(Boolean);
  return tokens.filter(t => /[A-Za-z0-9\u0600-\u06FF\u0400-\u04FF]/.test(t)).length;
}

// POST /api/bookings/rental -> create a rental booking record
router.post('/', verifyToken, async (req, res) => {
  try {
    const userId = req.userId;
    const {
      rentalId,
      customerName,
      customerEmail,
      customerPhone,
      cnic,
      startDate,
      endDate,
      quantity = 1
    } = req.body;

    if (!rentalId || !customerName || !startDate || !endDate) {
      return res.status(400).json({ error: 'rentalId, customerName, startDate and endDate are required' });
    }

    // enforce full name has at least 5 words (use robust counting)
    const nameWordCount = countWords(customerName);
    if (nameWordCount < 5) {
      console.error('BookingRental rejected: customerName word count too low', { customerName, nameWordCount });
      return res.status(400).json({ error: 'Full name must contain at least 5 words' });
    }

    const rental = await Rental.findById(rentalId);
    if (!rental) return res.status(404).json({ error: 'Rental not found' });

    const booking = new BookingRental({
      userId,
      rentalId,
      rentalName: rental.name,
      rentalCategory: rental.category,
      customerName,
      customerEmail,
      customerPhone,
      cnic,
      startDate,
      endDate,
      quantity: Number(quantity) || 1,
      price: rental.price
    });

    await booking.save();

    res.status(201).json({ message: 'BookingRental created', booking });
  } catch (err) {
    console.error('BookingRental POST error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/bookings/rental/mine -> list current user's rental bookings
router.get('/mine', verifyToken, async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId) return res.status(400).json({ error: 'Missing user context' });

    const bookings = await BookingRental
      .find({ userId })
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json(bookings || []);
  } catch (err) {
    console.error('BookingRental GET /mine error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
