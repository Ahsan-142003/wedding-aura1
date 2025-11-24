const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
dotenv.config();

const app = express();

// middleware
app.use(cors());
app.use(express.json());



// Routes for authentication
app.use('/api/auth', require('./routes/auth'));

// Admin routes
const adminRoutes = require('./routes/adminRoutes');
app.use('/api/admin', adminRoutes);

// Category routes (mounted under /api/admin to preserve current frontend URLs)
const categoryRoutes = require('./routes/categoryRoutes');
app.use('/api/category', categoryRoutes);


// vendor authentication

const vendorAuthRoutes = require('./routes/VendorAuth'); 
 
app.use('/api/vendor', vendorAuthRoutes); 

// vendor details page

app.use('/api/vendor', require('./routes/vendorDetailRoutes'));



const serviceRoutes = require('./routes/serviceRoutes');
// Serve uploads folder statically (using absolute path)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
// Routes for service
app.use('/api/services', serviceRoutes);

const bookingRoutes = require('./routes/bookingRoutes');
app.use('/api/bookings', bookingRoutes);

// BookingRental routes (rental bookings saved when adding to cart)
const bookingRentalRoutes = require('./routes/bookingRentalRoutes');
app.use('/api/bookings/rental', bookingRentalRoutes);



// Product routes
const productRoutes = require('./routes/productRoutes');
app.use('/api/products', productRoutes);

// Customize routes
const customizeRoutes = require('./routes/customizeRoutes');
app.use('/api/customize', customizeRoutes);

// Customization Order routes (new)
const customizeOrderRoutes = require('./routes/customizeOrderRoutes');
app.use('/api/customize-orders', customizeOrderRoutes);

// Rental routes
const rentalRoutes = require('./routes/rentalRoutes');
app.use('/api/rentals', rentalRoutes);

// Cart routes
const cartRoutes = require('./routes/cartRoutes');
app.use('/api/cart', cartRoutes);

// Wishlist routes
const whishlistRoutes = require('./routes/whishlist');
app.use('/api/whishlist', whishlistRoutes);

// Order routes (customer orders)
const orderHistoryRoutes = require('./routes/orderHistoryRoutes');
app.use('/api/orders', orderHistoryRoutes);

// ProductOrder routes (snapshots of cart -> orders per vendor support)
const productOrderRoutes = require('./routes/productOrderRoutes');
app.use('/api/product-orders', productOrderRoutes);

// Search routes (unified)
const searchRoutes = require('./routes/searchRoutes');
app.use('/api/search', searchRoutes);

// Sales routes
const salesRoutes = require('./routes/salesRoutes');
app.use('/api/sales', salesRoutes);








mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log('MongoDB connected'))
  .catch((err) => console.error('DB Error:', err));





// Connect to MongoDB and start the server only after successful connection
async function startServer() {
  try {
    // Set a short server selection timeout so connection failures surface quickly
      await mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true, serverSelectionTimeoutMS: 10000 });
    console.log('MongoDB connected');

      // initialize default admin after connection
      try {
        const Admin = require('./models/Admin');
        if (typeof Admin.initDefaultAdmin === 'function') {
          await Admin.initDefaultAdmin();
        }
      } catch (err) {
        console.warn('Could not initialize default admin:', err.message || err);
      }

    // START: Auto-cancel scheduler – cancels advance-requested bookings with no proof after timeout
    try {
  const BookingRental = require('./models/BookingRental');
  const AUTO_CANCEL_MS = 5 * 60 * 60 * 1000; // 5 hours
  const JOB_INTERVAL_MS = 5 * 60 * 1000; // run every 5 minutes

      const runAutoCancelJob = async () => {
        const cutoff = new Date(Date.now() - AUTO_CANCEL_MS);
        try {
          // Find bookings in advance state without proof where either advanceRequestedAt or createdAt is older than cutoff
          const candidates = await BookingRental.find({
            status: { $in: ['Advance Payment Requested', 'Advance Requested'] },
            paymentProofImage: null,
            $or: [
              { advanceRequestedAt: { $lt: cutoff } },
              { advanceRequestedAt: null, createdAt: { $lt: cutoff } }
            ]
          });

          if (Array.isArray(candidates) && candidates.length) {
            for (const expiredBooking of candidates) {
              // Cancel the expired booking
              expiredBooking.status = 'Cancelled';
              await expiredBooking.save();
              console.log(`[AutoCancel] Cancelled booking ${expiredBooking._id} for ${expiredBooking.customerName} (rentalId: ${expiredBooking.rentalId})`);

              // AUTO-PROMOTE: Find next pending booking for same rental with overlapping dates
              try {
                // Find all pending bookings for same rental that overlap with cancelled booking's dates
                const nextPendingBookings = await BookingRental.find({
                  rentalId: expiredBooking.rentalId,
                  status: 'Pending',
                  // Check date overlap: startDate <= expiredBooking.endDate AND endDate >= expiredBooking.startDate
                  startDate: { $lte: expiredBooking.endDate },
                  endDate: { $gte: expiredBooking.startDate }
                }).sort({ createdAt: 1 }); // Oldest first (FIFO queue)

                if (nextPendingBookings.length > 0) {
                  const nextBooking = nextPendingBookings[0];
                  
                  // Double-check: Make sure no other confirmed/advance booking conflicts with this customer's dates
                  const conflicts = await BookingRental.find({
                    _id: { $ne: nextBooking._id },
                    rentalId: nextBooking.rentalId,
                    status: { $in: ['Confirmed', 'Advance Payment Requested', 'Advance Requested'] },
                    startDate: { $lte: nextBooking.endDate },
                    endDate: { $gte: nextBooking.startDate }
                  });

                  if (conflicts.length === 0) {
                    // No conflicts - promote this booking to advance payment requested
                    nextBooking.status = 'Advance Payment Requested';
                    nextBooking.advanceRequestedAt = new Date();
                    await nextBooking.save();
                    console.log(`[AutoPromote] ✅ Promoted booking ${nextBooking._id} for customer ${nextBooking.customerName} to Advance Payment Requested (rentalId: ${nextBooking.rentalId}, dates: ${nextBooking.startDate} to ${nextBooking.endDate})`);
                  } else {
                    console.log(`[AutoPromote] ⚠️ Cannot promote booking ${nextBooking._id} - conflicts found with other bookings`);
                  }
                } else {
                  console.log(`[AutoPromote] No pending bookings found for rentalId: ${expiredBooking.rentalId} with overlapping dates`);
                }
              } catch (promoteErr) {
                console.error(`[AutoPromote] Error promoting next booking:`, promoteErr?.message || promoteErr);
              }
            }
          }
        } catch (jobErr) {
          console.error('[AutoCancel] Job error:', jobErr?.message || jobErr);
        }
      };

      // Kick off immediately, then on interval
      runAutoCancelJob();
      setInterval(runAutoCancelJob, JOB_INTERVAL_MS);
  // console.log(`[AutoCancel] Scheduler started. Timeout=${(AUTO_CANCEL_MS/1000/60/60).toFixed(2)}h, Interval=${(JOB_INTERVAL_MS/1000/60)}m`);
    } catch (schedErr) {
      console.warn('Auto-cancel scheduler could not start:', schedErr?.message || schedErr);
    }
    // END: Auto-cancel scheduler

    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  } catch (err) {
    console.error('DB Connection Error:', err);
    console.error('Ensure your MONGO_URI is correct and that the database is reachable (firewall, Atlas IP whitelist, credentials).');
    // Exit process so supervisor (pm2/docker) can restart or you can fix the config
    process.exit(1);
  }
}

startServer();

