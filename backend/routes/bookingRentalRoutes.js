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


// Helper function to process the rental booking queue (auto-cancel expired requests and advance next in line)
async function processRentalBookingQueue() {
  try {
    const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000); // 2 minutes ago

    // Find bookings with Advance Payment Requested but no payment proof (null or empty) and older than 2 minutes
    const expiredBookings = await BookingRental.find({
      status: { $in: ['Advance Payment Requested', 'Advance Requested'] },
      paymentProofImage: { $in: [null, ''] },
      advanceRequestedAt: { $lt: twoMinutesAgo }
    });

    const cancelledIds = [];
    for (const booking of expiredBookings) {
      // Double check before cancelling
      if (
        booking.status !== 'Cancelled' &&
        booking.status !== 'Confirmed' &&
        (!booking.paymentProofImage || booking.paymentProofImage === '')
      ) {
        booking.status = 'Cancelled';
        await booking.save();
        cancelledIds.push(booking._id);

        // Find next pending booking for the same rental
        const nextBooking = await BookingRental.findOne({
          rentalId: booking.rentalId,
          status: 'Pending'
        }).sort({ createdAt: 1 });

        if (nextBooking) {
          // Only promote if NO confirmed booking overlaps with this pending booking's dates
          const confirmedConflicts = await BookingRental.find({
            rentalId: nextBooking.rentalId,
            status: 'Confirmed',
            startDate: { $lte: nextBooking.endDate },
            endDate: { $gte: nextBooking.startDate }
          });

          if (confirmedConflicts.length === 0) {
            nextBooking.status = 'Advance Payment Requested';
            nextBooking.advanceRequestedAt = new Date();
            await nextBooking.save();
            console.log(`[AutoPromote] ✅ Promoted booking ${nextBooking._id} for customer ${nextBooking.customerName} to Advance Payment Requested (rentalId: ${nextBooking.rentalId}, dates: ${nextBooking.startDate} to ${nextBooking.endDate})`);
          } else {
            // Do NOT change status of any confirmed booking
            console.log(`[AutoPromote] ⚠️ Cannot promote booking ${nextBooking._id} - confirmed booking conflict found. No status changed for confirmed bookings.`);
          }
        }
      }
    }
    if (cancelledIds.length > 0) {
      console.log(`Processed queue: Cancelled ${cancelledIds.length} expired bookings and advanced next bookings.`);
    }
  } catch (err) {
    console.error('Error processing rental booking queue:', err);
  }
}

// Start interval-based auto-cancel logic (every 1 minute)
setInterval(processRentalBookingQueue, 60 * 1000);


// POST /api/bookings/rental -> create a rental booking record
router.post('/', verifyToken, async (req, res) => {
  await processRentalBookingQueue(); // Process queue before creating new booking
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

    // Find all non-cancelled and non-completed bookings for this rental
    const allBookingsForRental = await BookingRental.find({ rentalId }).sort({ createdAt: 1 });
    const activeBookings = allBookingsForRental.filter(b => b.status !== 'Cancelled' && b.status !== 'Completed');

    // Determine status for new booking
    let status = 'Pending';
    if (activeBookings.length === 0) {
      status = 'Advance Payment Requested';
    }

    // Nayi booking create karo
    const booking = new BookingRental({
      userId,
      rentalId,
      vendorId: rental.vendorId,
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
      status
    });

    if (status === 'Advance Payment Requested') {
      booking.advanceRequestedAt = new Date();
      // Send email to customer
      try {
        const emailService = require('../utils/emailService');
        await emailService.sendEmail({
          to: booking.customerEmail,
          subject: 'Advance Payment Required for Your Rental Booking',
          text: `Dear ${booking.customerName},\n\nYour rental booking is now in Advance Payment Requested status.\nBooking Dates: ${booking.startDate} to ${booking.endDate}\nAdvance Payment Required: Rs 1000\nPlease upload your payment proof within 2 minutes, otherwise your booking will be cancelled and the next customer will be promoted.\n\nThank you!\nWedding Aura Team`
        });
      } catch (e) {
        console.error('Failed to send advance payment email:', e);
      }
    }

    await booking.save();

    // After every new booking, ensure only first active booking is Advance Payment Requested, rest are Pending
    const updatedBookings = await BookingRental.find({ rentalId }).sort({ createdAt: 1 });
    let foundAdvance = false;
    for (const b of updatedBookings) {
      if (b.status !== 'Cancelled' && b.status !== 'Completed' && !foundAdvance) {
        if (b.status !== 'Advance Payment Requested') {
          b.status = 'Advance Payment Requested';
          b.advanceRequestedAt = new Date();
          await b.save();
        }
        foundAdvance = true;
      } else if (b.status !== 'Cancelled' && b.status !== 'Completed' && b.status !== 'Pending') {
        b.status = 'Pending';
        await b.save();
      }
    }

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
    // Populate rental to get image and vendorId
    const bookings = await BookingRental.find({ userId })
      .sort({ createdAt: -1 })
      .populate({ path: 'rentalId', select: 'image price vendorId' })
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

    // NEW LOGIC: If any confirmed booking exists for this rental and is not returned, product is unavailable for any booking attempt (before or after)
    const confirmedBooking = await BookingRental.findOne({
      rentalId,
      status: 'Confirmed',
      isReturned: false
    }).lean();

    const available = !confirmedBooking;
    res.json({
      available,
      conflicts: confirmedBooking ? [{ startDate: confirmedBooking.startDate, endDate: confirmedBooking.endDate }] : []
    });
  } catch (err) {
    console.error('Availability check error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update status (Confirm / Cancel) for a rental booking
router.put('/:id/status', async (req, res) => {
  await processRentalBookingQueue(); // Process queue before updating status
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

    // Restrict status changes for completed bookings
    if (booking.status === 'Completed') {
      return res.status(400).json({ error: 'Booking is already completed. Status cannot be changed.' });
    }
    // Restrict status changes for cancelled bookings
    if (booking.status === 'Cancelled') {
      return res.status(400).json({ error: 'Booking is already cancelled. Status cannot be changed.' });
    }

    // Pending -> Advance Payment Requested (only if no other non-cancelled booking is Advance Payment Requested)
    if (booking.status === 'Pending' && status === 'Advance Payment Requested') {
      // Check if any other non-cancelled booking for same rental is Advance Payment Requested
      const otherAdvance = await BookingRental.findOne({
        rentalId: booking.rentalId,
        status: 'Advance Payment Requested',
        _id: { $ne: id }
      });
      if (otherAdvance) {
        return res.status(409).json({ error: 'Another booking is already in Advance Payment Requested state. Wait for it to complete or cancel.' });
      }
      booking.status = 'Advance Payment Requested';
      booking.advanceRequestedAt = new Date();
      await booking.save();
      // Send email to customer
      try {
        const emailService = require('../utils/emailService');
        await emailService.sendEmail({
            to: booking.customerEmail,
            subject: 'Advance Payment Required for Your Rental Booking',
            text: `Dear ${booking.customerName},\n\nYour rental booking is now in Advance Payment Requested status.\nBooking Dates: ${booking.startDate} to ${booking.endDate}\nAdvance Payment Required: Rs 1000\nPlease upload your payment proof within 2 minutes, otherwise your booking will be cancelled and the next customer will be promoted.\n\nThank you!\nWedding Aura Team`
          });
      } catch (e) {
        console.error('Failed to send advance payment email:', e);
      }
      return res.json({ message: 'Status updated', booking });
    }

    // Advance Payment Requested -> Confirmed (only if payment proof uploaded)
    if (isAdvance(booking.status) && status === 'Confirmed') {
      if (!booking.paymentProofImage) {
        return res.status(400).json({ error: 'Payment proof required before confirming.' });
      }
      // Check for date conflicts before confirming
      const conflicts = await BookingRental.find({
        _id: { $ne: id },
        rentalId: booking.rentalId,
        status: 'Confirmed',
        startDate: { $lte: booking.endDate },
        endDate: { $gte: booking.startDate }
      });
      if (conflicts.length > 0) {
        return res.status(409).json({ error: 'Cannot confirm: This rental is already confirmed for another customer during these dates.', conflicts });
      }
      booking.status = 'Confirmed';
      // Ensure quantity is set (if not already)
      if (!booking.quantity) booking.quantity = 1;
      await booking.save();
      // Send confirmation email to customer
      try {
        const emailService = require('../utils/emailService');
        await emailService.sendEmail({
          to: booking.customerEmail,
          subject: 'Your Rental Booking is Confirmed',
          text: `Dear ${booking.customerName},\n\nCongratulations! Your rental booking has been confirmed.\nProduct: ${booking.rentalName}\nQuantity: ${booking.quantity}\nPrice: Rs ${booking.price}\nBooking Dates: ${booking.startDate} to ${booking.endDate}\nYou can now visit the shop to pick up your order.\n\nImportant: If you do not return the rental product according to your commitment/duration, a penalty/late fine will be charged equal to the per day rent.\n\nThank you for choosing Wedding Aura!\nWedding Aura Team`
        });
      } catch (e) {
        console.error('Failed to send confirmation email:', e);
      }
      // Auto-cancel all overlapping pending/advance bookings
      const overlapping = await BookingRental.find({
        _id: { $ne: id },
        rentalId: booking.rentalId,
        status: { $in: ['Pending', 'Advance Payment Requested', 'Advance Requested'] },
        startDate: { $lte: booking.endDate },
        endDate: { $gte: booking.startDate }
      });
      for (const b of overlapping) {
        b.status = 'Cancelled';
        await b.save();
      }
      return res.json({ message: 'Status updated', booking });
    }

    // Advance Payment Requested -> Cancelled
    if (isAdvance(booking.status) && status === 'Cancelled') {
      booking.status = 'Cancelled';
      await booking.save();
      // Send cancellation email if payment proof was uploaded
      if (booking.paymentProofImage) {
        try {
          const emailService = require('../utils/emailService');
          await emailService.sendEmail({
            to: booking.customerEmail,
            subject: 'Your Rental Booking Has Been Cancelled',
            text: `Dear ${booking.customerName},\n\nYour rental booking has been cancelled because the payment you sent was incorrect or could not be verified.\nBooking Dates: ${booking.startDate} to ${booking.endDate}\nIf you believe this is a mistake, please contact support.\n\nThank you!\nWedding Aura Team`
          });
        } catch (e) {
          console.error('Failed to send cancellation email:', e);
        }
      }
      // Promote next pending booking to Advance Payment Requested
      const nextPending = await BookingRental.findOne({
        rentalId: booking.rentalId,
        status: 'Pending'
      }).sort({ createdAt: 1 });
      if (nextPending) {
        nextPending.status = 'Advance Payment Requested';
        nextPending.advanceRequestedAt = new Date();
        await nextPending.save();
        // Send email to next customer
        try {
          const emailService = require('../utils/emailService');
          await emailService.sendEmail({
            to: nextPending.customerEmail,
            subject: 'Advance Payment Required for Your Rental Booking',
            text: `Dear ${nextPending.customerName},\n\nYour rental booking is now in Advance Payment Requested status.\nBooking Dates: ${nextPending.startDate} to ${nextPending.endDate}\nAdvance Payment Required: Rs 1000\nPlease upload your payment proof within 2 minutes, otherwise your booking will be cancelled and the next customer will be promoted.\n\nThank you!\nWedding Aura Team`
          });
        } catch (e) {
          console.error('Failed to send advance payment email:', e);
        }
      }
      return res.json({ message: 'Status updated', booking });
    }

    // Pending -> Cancelled
    if (booking.status === 'Pending' && status === 'Cancelled') {
      booking.status = 'Cancelled';
      await booking.save();
      // If there is no Advance Payment Requested booking, promote next pending
      const advanceExists = await BookingRental.findOne({
        rentalId: booking.rentalId,
        status: 'Advance Payment Requested'
      });
      if (!advanceExists) {
        const nextPending = await BookingRental.findOne({
          rentalId: booking.rentalId,
          status: 'Pending'
        }).sort({ createdAt: 1 });
        if (nextPending) {
          nextPending.status = 'Advance Payment Requested';
          nextPending.advanceRequestedAt = new Date();
          await nextPending.save();
          // Send email to next customer
          try {
            const emailService = require('../utils/emailService');
            await emailService.sendEmail({
                to: nextPending.customerEmail,
                subject: 'Advance Payment Required for Your Rental Booking',
                text: `Dear ${nextPending.customerName},\n\nYour rental booking is now in Advance Payment Requested status.\nBooking Dates: ${nextPending.startDate} to ${nextPending.endDate}\nPlease upload your payment proof within 2 minutes, otherwise your booking will be cancelled and the next customer will be promoted.\n\nThank you!\nWedding Aura Team`
              });
          } catch (e) {
            console.error('Failed to send advance payment email:', e);
          }
        }
      }
      return res.json({ message: 'Status updated', booking });
    }

    return res.status(400).json({ error: 'Invalid status change or transition.' });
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
    booking.status = 'Completed'; // Update status to 'Completed'
    await booking.save();

    res.json({ message: 'Booking marked as returned', booking });
  } catch (err) {
    console.error('BookingRental PUT /:id/return error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Auto-cancel bookings where advance was requested but no payment proof uploaded within 2 minutes
// Auto-cancel bookings where advance was requested but no payment proof uploaded within 2 minutes
router.post('/auto-cancel-expired', async (req, res) => {
  try {
    await processRentalBookingQueue(); // Ensure queue is processed even if this endpoint is directly called
    res.json({
      message: `Manually triggered queue processing completed.`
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
  await processRentalBookingQueue(); // Process queue before processing payment proof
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
  await processRentalBookingQueue(); // Process queue before processing payment proof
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
