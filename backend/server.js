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

// Rental routes
const rentalRoutes = require('./routes/rentalRoutes');
app.use('/api/rentals', rentalRoutes);

// Cart routes
const cartRoutes = require('./routes/cartRoutes');
app.use('/api/cart', cartRoutes);

// Wishlist routes
const whishlistRoutes = require('./routes/whishlist');
app.use('/api/whishlist', whishlistRoutes);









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
          }).lean();

          if (Array.isArray(candidates) && candidates.length) {
            const ids = candidates.map(c => c._id);
            await BookingRental.updateMany({ _id: { $in: ids } }, { $set: { status: 'Cancelled' } });
            console.log(`[AutoCancel] Cancelled ${ids.length} expired booking(s):`, ids.join(', '));
          }
        } catch (jobErr) {
          console.error('[AutoCancel] Job error:', jobErr?.message || jobErr);
        }
      };

      // Kick off immediately, then on interval
      runAutoCancelJob();
      setInterval(runAutoCancelJob, JOB_INTERVAL_MS);
      // console.log(`[AutoCancel] Scheduler started. Timeout=${(AUTO_CANCEL_MS/1000/60/60).toFixed(2)}h, Interval=${JOB_INTERVAL_MS/1000/60}m`);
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

