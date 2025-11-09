const express = require('express');
const router = express.Router();
const BookingRental = require('../models/BookingRental');
const Rental = require('../models/Rental');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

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
    let { status } = req.body;
    const allowed = ['Advance Requested', 'Advance Payment Requested', 'Cancelled', 'Confirmed'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    // Normalize legacy to new label
    if (status === 'Advance Requested') status = 'Advance Payment Requested';
    const booking = await BookingRental.findById(id);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    
    // Helper check for advance state
    const isAdvance = (s) => s === 'Advance Requested' || s === 'Advance Payment Requested';

    // Validate transitions: Pending -> Advance Payment Requested/Cancelled; Advance Payment Requested -> Confirmed/Cancelled
    if (booking.status === 'Pending' && !(isAdvance(status) || status === 'Cancelled')) {
      return res.status(400).json({ error: `Cannot change status from ${booking.status} to ${status}` });
    }
    if (isAdvance(booking.status) && !['Confirmed', 'Cancelled'].includes(status)) {
      return res.status(400).json({ error: `Cannot change status from ${booking.status} to ${status}` });
    }
    if (booking.status === 'Confirmed' || booking.status === 'Cancelled') {
      return res.status(400).json({ error: `Booking already in final state: ${booking.status}` });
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
// ---- Payment Proof Upload Endpoint ----
// Configure Multer storage (ensure directory exists)
const proofDir = path.join(__dirname, '..', 'uploads', 'vendorPayments');
if (!fs.existsSync(proofDir)) {
  fs.mkdirSync(proofDir, { recursive: true });
}
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, proofDir);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    const base = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9-_]/g, '_');
    cb(null, `${base}_${Date.now()}${ext}`);
  }
});
// Relaxed: accept any image type (and some browsers send HEIC as application/octet-stream)
const fileFilter = (req, file, cb) => {
  // Allow all files to avoid blocking user uploads; frontend can still preview images
  // If you want to restrict to images only, use: if (!file.mimetype.startsWith('image/')) return cb(new Error('Only images allowed'))
  cb(null, true);
};
const upload = multer({ storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });

// POST /api/bookings/rental/:id/advance-proof
router.post('/:id/advance-proof', verifyToken, upload.single('paymentProof'), async (req, res) => {
  try {
    const { id } = req.params;
    const booking = await BookingRental.findById(id);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    if (String(booking.userId) !== String(req.userId)) {
      return res.status(403).json({ error: 'Not authorized to upload proof for this booking' });
    }
    if (!(booking.status === 'Advance Payment Requested' || booking.status === 'Advance Requested')) {
      return res.status(400).json({ error: 'Advance proof can only be uploaded when advance is requested' });
    }
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    // Save relative path for frontend access via /uploads
    const relativePath = path.join('vendorPayments', req.file.filename).replace(/\\/g, '/');
    booking.paymentProofImage = relativePath;
    booking.paymentProofUploadedAt = new Date();
    await booking.save();

    res.json({ message: 'Payment proof uploaded', booking });
  } catch (err) {
    console.error('Advance proof upload error:', err);
    res.status(500).json({ error: err.message || 'Server error' });
  }
});

// Backward-compatible endpoint matching current frontend usage
router.post('/upload-payment-proof', verifyToken, upload.single('paymentProof'), async (req, res) => {
  try {
    const { bookingId } = req.body;
    if (!bookingId) return res.status(400).json({ error: 'bookingId is required' });
    req.params.id = bookingId; // for reuse we could forward but simply duplicate logic

    const booking = await BookingRental.findById(bookingId);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    if (String(booking.userId) !== String(req.userId)) {
      return res.status(403).json({ error: 'Not authorized to upload proof for this booking' });
    }
    if (!(booking.status === 'Advance Payment Requested' || booking.status === 'Advance Requested')) {
      return res.status(400).json({ error: 'Advance proof can only be uploaded when advance is requested' });
    }
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const relativePath = path.join('vendorPayments', req.file.filename).replace(/\\/g, '/');
    booking.paymentProofImage = relativePath;
    booking.paymentProofUploadedAt = new Date();
    await booking.save();

    res.json({ message: 'Payment proof uploaded', booking });
  } catch (err) {
    console.error('Advance proof upload error:', err);
    res.status(500).json({ error: err.message || 'Server error' });
  }
});
