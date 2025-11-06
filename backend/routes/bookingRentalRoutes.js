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

    // Validate required fields - NO word count restriction on customerName
    if (!rentalId || !customerName || !startDate || !endDate) {
      return res.status(400).json({ error: 'rentalId, customerName, startDate and endDate are required' });
    }

    // Trim and sanitize customerName - accept any non-empty name
    const trimmedName = (customerName || '').toString().trim();
    if (!trimmedName) {
      return res.status(400).json({ error: 'Customer name cannot be empty' });
    }

    const rental = await Rental.findById(rentalId);
    if (!rental) return res.status(404).json({ error: 'Rental not found' });

    const booking = new BookingRental({
      userId,
      rentalId,
      rentalName: rental.name,
      rentalCategory: rental.category,
      customerName: trimmedName,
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

// GET /api/bookings/rental/mine -> list bookings for logged-in user
router.get('/mine', verifyToken, async (req, res) => {
  try {
    const userId = req.userId;
    const bookings = await BookingRental.find({ userId })
      .sort({ createdAt: -1 })
      .lean();

    res.json(bookings || []);
  } catch (err) {
    console.error('BookingRental GET /mine error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
