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

// ADMIN/VENDOR: list all rental bookings (optional vendor filter via rental vendorId)
router.get('/all', async (req, res) => {
  try {
    const { vendorId } = req.query;
    let query = {};
    if (vendorId) {
      // Need rentals by vendor to filter bookingRental by rentalId
      const rentals = await Rental.find({ vendorId }).select('_id');
      const rentalIds = rentals.map(r => r._id);
      query.rentalId = { $in: rentalIds };
    }
    const bookings = await BookingRental.find(query).sort({ createdAt: -1 }).lean();
    res.json(bookings || []);
  } catch (err) {
    console.error('BookingRental GET /all error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update status (Confirm / Cancel) for a rental booking
router.put('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const allowed = ['Confirmed', 'Cancelled', 'Completed'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    const booking = await BookingRental.findById(id);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    if (booking.status !== 'Pending' && status !== 'Completed') {
      // Only allow transitions from Pending to Confirmed/Cancelled, Completed allowed from Confirmed
      if (!(booking.status === 'Confirmed' && status === 'Completed')) {
        return res.status(400).json({ error: `Cannot change status from ${booking.status} to ${status}` });
      }
    }
    booking.status = status;
    await booking.save();
    res.json({ message: 'Status updated', booking });
  } catch (err) {
    console.error('BookingRental PUT /:id/status error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
