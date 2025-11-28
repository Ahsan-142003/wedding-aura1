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
      duration,
      quantity = 1,
      color // Added color to destructuring
    } = req.body;

    // Validate required fields
    if (!rentalId || !customerName || !startDate || !duration) {
      return res.status(400).json({ error: 'rentalId, customerName, startDate and duration are required' });
    }

    const calculatedEndDate = new Date(startDate);
    calculatedEndDate.setDate(calculatedEndDate.getDate() + duration);
    const endDate = calculatedEndDate.toISOString().split('T')[0];

    // Trim and sanitize customerName - accept any non-empty name
    const trimmedName = (customerName || '').toString().trim();
    if (!trimmedName) {
      return res.status(400).json({ error: 'Customer name cannot be empty' });
    }

    const rental = await Rental.findById(rentalId);
    if (!rental) return res.status(404).json({ error: 'Rental not found' });

    // Check availability: block if any CONFIRMED booking overlaps with requested dates
    // Two date ranges overlap if: (start1 <= end2) AND (end1 >= start2)
    const conflictingBookings = await BookingRental.find({
      rentalId,
      status: 'Confirmed',
      // Date overlap check: confirmed booking overlaps if its start <= our end AND its end >= our start
      startDate: { $lte: endDate },
      endDate: { $gte: startDate }
    });

    // Silent availability check
    
    if (conflictingBookings.length > 0) {
      // Conflicts found - silent logging removed
      return res.status(409).json({ 
        error: 'This rental is already booked for the selected dates. Please choose different dates.',
        conflicts: conflictingBookings.map(b => ({
          startDate: b.startDate,
          endDate: b.endDate,
          customerName: b.customerName
        }))
      });
    }

    // Determine effective price (respect sale if active)
    let effectivePrice = rental.price;
    if (rental.isOnSale && Number(rental.salePercentage) > 0) {
      effectivePrice = Math.round(rental.price * (1 - Number(rental.salePercentage) / 100));
    }

    // Nayi booking create karo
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
      duration,
      endDate,
      quantity: Number(quantity) || 1,
      color,
      price: effectivePrice,
      isOnSale: !!rental.isOnSale,
      salePercentage: Number(rental.salePercentage) || 0,
      status: 'Pending'
    });

    await booking.save();

    // After a booking is confirmed for a rental and date range, no new booking for overlapping dates can get 'Advance Payment Requested'
    // Find all non-cancelled bookings for this rental that overlap with the requested dates
    const overlappingBookings = await BookingRental.find({
      rentalId,
      status: { $ne: 'Cancelled' },
      startDate: { $lte: endDate },
      endDate: { $gte: startDate }
    }).sort({ createdAt: 1 });

    // Check if any confirmed booking exists in overlapping bookings
    const hasConfirmed = overlappingBookings.some(b => b.status === 'Confirmed');

    if (hasConfirmed) {
      // If any confirmed booking exists, all new bookings for overlapping dates stay Pending
      for (let b of overlappingBookings) {
        if (b.status !== 'Cancelled' && b.status !== 'Confirmed') {
          if (b.status !== 'Pending') {
            b.status = 'Pending';
            await b.save();
          }
        }
      }
    } else {
      // No confirmed booking exists, so only the earliest non-cancelled booking gets Advance Payment Requested
      let firstNonCancelled = null;
      for (let b of overlappingBookings) {
        if (!firstNonCancelled && b.status !== 'Cancelled') {
          firstNonCancelled = b;
        }
      }
      for (let b of overlappingBookings) {
        if (b.status === 'Cancelled') continue;
        if (firstNonCancelled && b._id.equals(firstNonCancelled._id)) {
          if (b.status !== 'Advance Payment Requested') {
            b.status = 'Advance Payment Requested';
            await b.save();
            // Timer logic for first booking
            setTimeout(async () => {
              try {
                const latest = await BookingRental.findById(b._id);
                if (latest && !latest.paymentProofImage && latest.status === 'Advance Payment Requested') {
                  latest.status = 'Cancelled';
                  await latest.save();
                  console.log(`Booking ${latest._id} auto-cancelled due to no payment proof.`);
                  // Promote next booking in same rental and overlapping dates
                  const nextBooking = await BookingRental.findOne({
                    rentalId,
                    status: 'Pending',
                    startDate: { $lte: endDate },
                    endDate: { $gte: startDate }
                  }).sort({ createdAt: 1 });
                  if (nextBooking) {
                    nextBooking.status = 'Advance Payment Requested';
                    await nextBooking.save();
                    setTimeout(async () => {
                      try {
                        const latestNext = await BookingRental.findById(nextBooking._id);
                        if (latestNext && !latestNext.paymentProofImage && latestNext.status === 'Advance Payment Requested') {
                          latestNext.status = 'Cancelled';
                          await latestNext.save();
                          console.log(`Booking ${latestNext._id} auto-cancelled due to no payment proof.`);
                          // Recursively promote next if needed
                          const nextNextBooking = await BookingRental.findOne({
                            rentalId,
                            status: 'Pending',
                            startDate: { $lte: endDate },
                            endDate: { $gte: startDate }
                          }).sort({ createdAt: 1 });
                          if (nextNextBooking) {
                            nextNextBooking.status = 'Advance Payment Requested';
                            await nextNextBooking.save();
                            // Optionally, set another timer here if desired
                          }
                        }
                      } catch (err) {
                        console.error('Auto-cancel booking error:', err);
                      }
                    }, 2 * 60 * 1000);
                  }
                }
              } catch (err) {
                console.error('Auto-cancel booking error:', err);
              }
            }, 2 * 60 * 1000);
          }
        } else {
          if (b.status !== 'Pending') {
            b.status = 'Pending';
            await b.save();
          }
        }
      }
    }
    // End of status assignment and timer logic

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
    // Populate rental to get image
    const bookings = await BookingRental.find({ userId })
      .sort({ createdAt: -1 })
      .populate({ path: 'rentalId', select: 'image price' })
      .lean();

    // Attach rental image to each booking for frontend
    const bookingsWithImage = bookings.map(b => {
      let rentalImg = '';
      let rentalOriginalPrice = null;
      if (b.rentalId) {
        if (b.rentalId.image) rentalImg = b.rentalId.image;
        if (typeof b.rentalId.price !== 'undefined') rentalOriginalPrice = b.rentalId.price;
      }
      return { ...b, image: rentalImg, rentalOriginalPrice };
    });

    res.json(bookingsWithImage || []);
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
    const bookings = await BookingRental.find(query)
      .populate({ path: 'rentalId', select: 'name image' }) // Populate rentalId with name and image
      .sort({ createdAt: -1 })
      .lean();

    // Optionally, flatten the rental details into the booking object
    const bookingsWithRentalDetails = bookings.map(booking => {
      const rentalDetails = booking.rentalId ? {
        rentalName: booking.rentalId.name,
        rentalImage: booking.rentalId.image
      } : { rentalName: 'Unknown Rental', rentalImage: '' };
      return { ...booking, ...rentalDetails, rentalId: booking.rentalId?._id }; // Replace populated rentalId with just its ID
    });

    res.json(bookingsWithRentalDetails || []);
  } catch (err) {
    console.error('BookingRental GET /all error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// NEW: Check availability for a rental within date range
// GET /api/bookings/rental/check-availability?rentalId=xxx&startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
router.get('/check-availability', async (req, res) => {
  try {
    const { rentalId, startDate, endDate } = req.query;
    if (!rentalId || !startDate || !endDate) {
      return res.status(400).json({ error: 'rentalId, startDate, and endDate are required' });
    }

    const conflicts = await BookingRental.find({
      rentalId,
      status: 'Confirmed', // Still only confirmed bookings create hard conflicts
      isReturned: false, // Only consider bookings that have NOT been returned
      startDate: { $lte: endDate },
      endDate: { $gte: startDate }
    }).lean();

    const available = conflicts.length === 0;
    res.json({ 
      available, 
      conflicts: conflicts.map(b => ({ startDate: b.startDate, endDate: b.endDate }))
    });
  } catch (err) {
    console.error('Availability check error:', err);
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
    if (booking.status === 'Confirmed') {
      return res.status(400).json({ error: 'Confirmed booking status cannot be changed.' });
    }
    if (booking.status === 'Cancelled') {
      return res.status(400).json({ error: `Booking already in final state: ${booking.status}` });
    }
    
    // NEW: When requesting advance payment, check if another booking for same dates already has advance requested
    if (isAdvance(status) && booking.status === 'Pending') {
      // Checking advance conflicts - silent
      
      // Find all other bookings with advance-related status for same rental
      const allAdvanceBookings = await BookingRental.find({
        _id: { $ne: id }, // exclude current booking
        rentalId: booking.rentalId,
        status: { $in: ['Advance Payment Requested', 'Advance Requested', 'Confirmed'] }
      });

      // Silent conflict check
      
      // Check date overlap manually for string dates (format: YYYY-MM-DD)
      const advanceConflicts = allAdvanceBookings.filter(b => {
        // Two date ranges overlap if: start1 <= end2 AND end1 >= start2
        const overlap = b.startDate <= booking.endDate && b.endDate >= booking.startDate;
        return overlap;
      });

      // Silent conflict logging removed

      if (advanceConflicts.length > 0) {
        // Blocking advance request - silent
        return res.status(409).json({ 
          error: 'Cannot request advance: Another customer already has an advance payment request or confirmed booking for these dates.',
          message: 'You can only process one booking at a time for the same rental and dates. Please complete or cancel the existing booking first.',
          conflicts: advanceConflicts.map(b => ({
            bookingId: b._id,
            customerName: b.customerName,
            status: b.status,
            startDate: b.startDate,
            endDate: b.endDate
          }))
        });
      } else {
        // No conflicts - allowed to proceed
      }
    }
    
    // IMPORTANT: When confirming a booking, check if dates are still available
    if (status === 'Confirmed') {
      const conflicts = await BookingRental.find({
        _id: { $ne: id }, // exclude current booking
        rentalId: booking.rentalId,
        status: 'Confirmed',
        startDate: { $lte: booking.endDate },
        endDate: { $gte: booking.startDate }
      });

      if (conflicts.length > 0) {
        console.log(`Cannot confirm booking ${id} - conflicts found:`, conflicts.map(b => ({ id: b._id, start: b.startDate, end: b.endDate })));
        return res.status(409).json({ 
          error: 'Cannot confirm: This rental is already confirmed for another customer during these dates.',
          conflicts: conflicts.map(b => ({
            startDate: b.startDate,
            endDate: b.endDate,
            customerName: b.customerName
          }))
        });
      }
    }

    booking.status = status;
    
    // If changing to Advance Payment Requested, set timestamp for auto-cancellation check
    if (isAdvance(status)) {
      booking.advanceRequestedAt = new Date();
    }
    
    await booking.save();
    
    // NEW: Auto-cancel conflicting bookings when this booking is confirmed
    if (status === 'Confirmed') {
      try {
        // console.log(`[AutoCancel] Booking ${id} confirmed. Checking for conflicts...`);
        // console.log(`[AutoCancel] Rental ID: ${booking.rentalId}, Dates: ${booking.startDate} to ${booking.endDate}`);
        
        // Find all other bookings (Pending or Advance Payment Requested) that overlap with this confirmed booking
        const conflictingBookings = await BookingRental.find({
          _id: { $ne: id }, // exclude current booking
          rentalId: booking.rentalId,
          status: { $in: ['Pending', 'Advance Payment Requested', 'Advance Requested'] },
          startDate: { $lte: booking.endDate },
          endDate: { $gte: booking.startDate }
        });

        // console.log(`[AutoCancel] Found ${conflictingBookings.length} conflicting bookings to cancel`);

        if (conflictingBookings.length > 0) {
          // Cancel all conflicting bookings
          for (const conflictBooking of conflictingBookings) {
            conflictBooking.status = 'Cancelled';
            await conflictBooking.save();
            // console.log(`[AutoCancel] ✅ Cancelled booking ${conflictBooking._id} for ${conflictBooking.customerName} - Conflicting with confirmed booking ${id}`);
          }
          // console.log(`[AutoCancel] Total ${conflictingBookings.length} conflicting bookings cancelled after confirming booking ${id}`);
        } else {
          // console.log(`[AutoCancel] No conflicting bookings found to cancel`);
        }
      } catch (autoCancelErr) {
        console.error('[AutoCancel] Error cancelling conflicting bookings:', autoCancelErr?.message || autoCancelErr);
        // Don't block the confirmation - just log the error
      }
    }
    
    res.json({ message: 'Status updated', booking });
  } catch (err) {
    console.error('BookingRental PUT /:id/status error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// NEW: PUT /api/bookings/rental/:id/return -> Mark a booking as returned
// This endpoint would typically be protected and only accessible by the vendor who owns the rental
router.put('/:id/return', async (req, res) => {
  try {
    const { id } = req.params;
    const booking = await BookingRental.findById(id);

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    if (booking.isReturned) {
      return res.status(400).json({ message: 'Booking already marked as returned' });
    }

    booking.isReturned = true;
    booking.status = 'Returned'; // Update status to 'Returned'
    await booking.save();

    res.json({ message: 'Booking marked as returned', booking });
  } catch (err) {
    console.error('BookingRental PUT /:id/return error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Auto-cancel bookings where advance was requested but no payment proof uploaded within 5 hours
router.post('/auto-cancel-expired', async (req, res) => {
  try {
    const fiveHoursAgo = new Date(Date.now() - 5 * 60 * 60 * 1000); // 5 hours ago
    
    // Find bookings with Advance Payment Requested but no payment proof and older than 5 hours
    const expiredBookings = await BookingRental.find({
      status: { $in: ['Advance Payment Requested', 'Advance Requested'] },
      paymentProofImage: null,
      advanceRequestedAt: { $lt: fiveHoursAgo }
    });

  // console.log(`Found ${expiredBookings.length} expired bookings to cancel`);

    // Cancel each expired booking
    const cancelledIds = [];
    for (const booking of expiredBookings) {
      booking.status = 'Cancelled';
      await booking.save();
      cancelledIds.push(booking._id);
  // console.log(`Auto-cancelled booking ${booking._id} for ${booking.customerName} - No payment proof uploaded within 5 hours`);
    }

    res.json({ 
      message: `Cancelled ${cancelledIds.length} expired bookings`,
      cancelledIds 
    });
  } catch (err) {
    console.error('Auto-cancel error:', err);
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
