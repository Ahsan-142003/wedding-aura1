const express = require('express');
const router = express.Router();
const Admin = require('../models/Admin');
const Vendor = require('../models/Vendor');
const VendorDetails = require('../models/VendorDetails');
// Category endpoints moved to routes/categoryRoutes.js
const dayjs = require('dayjs');
const jwt = require('jsonwebtoken');
const { verifyAdmin, JWT_SECRET } = require('../middleware/auth');
const { generateOTP, sendOTPEmail } = require('../utils/emailService');

// Admin login route
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const admin = await Admin.findOne({ email });
    if (!admin || admin.password !== password) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    // Issue JWT for admin with 2h expiry
    const token = jwt.sign({ id: admin._id, email: admin.email, role: 'admin' }, JWT_SECRET, { expiresIn: '2h' });
    res.json({
      message: 'Login successful',
      admin: { email: admin.email },
      token
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Send OTP to admin's email
router.post('/send-otp', async (req, res) => {
  const { email } = req.body;

  try {
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    // Check if admin exists
    const admin = await Admin.findOne({ email });
    if (!admin) {
      return res.status(404).json({ error: 'Admin not found with this email' });
    }

    // Generate OTP
    const otp = generateOTP();
    
    // Set OTP expiry to 2 minutes from now
    const otpExpiry = new Date(Date.now() + 2 * 60 * 1000);
    
    // Save OTP to database
    admin.otp = otp;
    admin.otpExpiry = otpExpiry;
    await admin.save();

    // Send OTP via email
    const emailResult = await sendOTPEmail(email, otp, 'Admin');
    
    if (emailResult.success) {
      res.status(200).json({ 
        message: 'OTP sent successfully to your email',
        email: email 
      });
    } else {
      res.status(500).json({ error: 'Failed to send OTP email' });
    }
  } catch (error) {
    console.error('Send OTP error:', error);
    res.status(500).json({ error: 'Server error while sending OTP' });
  }
});

// Verify OTP and login admin
router.post('/verify-otp', async (req, res) => {
  const { email, otp } = req.body;

  try {
    if (!email || !otp) {
      return res.status(400).json({ error: 'Email and OTP are required' });
    }

    // Find admin
    const admin = await Admin.findOne({ email });
    if (!admin) {
      return res.status(404).json({ error: 'Admin not found' });
    }

    // Check if OTP exists
    if (!admin.otp || !admin.otpExpiry) {
      return res.status(400).json({ error: 'No OTP request found. Please request a new OTP' });
    }

    // Check if OTP has expired
    if (new Date() > admin.otpExpiry) {
      // Clear expired OTP
      admin.otp = null;
      admin.otpExpiry = null;
      await admin.save();
      return res.status(400).json({ error: 'OTP has expired. Please request a new OTP' });
    }

    // Verify OTP
    if (admin.otp !== otp) {
      return res.status(401).json({ error: 'Invalid OTP' });
    }

    // OTP is valid - clear it and generate token
    admin.otp = null;
    admin.otpExpiry = null;
    await admin.save();

    // Generate JWT token
    const token = jwt.sign(
      { id: admin._id, email: admin.email, role: 'admin' },
      JWT_SECRET,
      { expiresIn: '2h' }
    );

    res.status(200).json({ 
      message: 'OTP verified successfully',
      admin: { email: admin.email },
      token: token
    });
  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({ error: 'Server error during OTP verification' });
  }
});

// Reject vendor (set isRejected in both Vendor and VendorDetails, and isApproved false)
router.put('/reject/:id', verifyAdmin, async (req, res) => {
  try {
    // Ensure vendor has submitted details before rejecting
    const vendorObj = await Vendor.findById(req.params.id);
    if (!vendorObj) return res.status(404).json({ message: 'Vendor not found' });
    const details = await VendorDetails.findOne({ email: vendorObj.email });
    if (!details || !details.isSubmitted) {
      return res.status(400).json({ message: 'Vendor has not submitted details for approval.' });
    }
    // Reject in Vendor
    const vendor = await Vendor.findByIdAndUpdate(req.params.id, { isRejected: true, isApproved: false }, { new: true });
    // Reject in VendorDetails (by email)
    if (vendor && vendor.email) {
      await VendorDetails.findOneAndUpdate(
        { email: vendor.email },
        { isRejected: true, isApproved: false, approvedAt: null }
      );
    }
    res.json({ message: 'Vendor rejected' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all vendors
router.get('/vendors', verifyAdmin, async (req, res) => {
  try {
    const vendors = await Vendor.find();
    res.json(vendors);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Approve vendor (set isApproved in both Vendor and VendorDetails)
router.put('/approve/:id', verifyAdmin, async (req, res) => {
  try {
    // Ensure vendor has submitted details before approving
    const vendorObj = await Vendor.findById(req.params.id);
    if (!vendorObj) return res.status(404).json({ message: 'Vendor not found' });
    const details = await VendorDetails.findOne({ email: vendorObj.email });
    if (!details || !details.isSubmitted) {
      return res.status(400).json({ message: 'Vendor has not submitted details for approval.' });
    }
    // Approve in Vendor (set isRejected to false)
    const vendor = await Vendor.findByIdAndUpdate(
      req.params.id,
      { isApproved: true, isRejected: false },
      { new: true }
    );
    // Approve in VendorDetails (set isRejected to false)
    if (vendor && vendor.email) {
      await VendorDetails.findOneAndUpdate(
        { email: vendor.email },
        { isApproved: true, isRejected: false, approvedAt: new Date() }
      );
    }
    res.json({ message: 'Vendor approved' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Helper: Aggregate approved vendors by period
function aggregateByPeriod(vendors, period) {
  const result = {};
  vendors.forEach(v => {
    if (!v.isApproved || !v.approvedAt) return;
    let key;
    if (period === 'weekly') {
      key = dayjs(v.approvedAt).format('ddd'); // e.g. Mon, Tue
    } else if (period === 'monthly') {
      key = dayjs(v.approvedAt).format('MMM'); // e.g. Jan, Feb
    } else if (period === 'yearly') {
      key = dayjs(v.approvedAt).format('YYYY');
    }
    result[key] = (result[key] || 0) + 1000; // Rs. 1000 per approval
  });
  return result;
}

// API: Get real revenue chart data
router.get('/revenue-chart', verifyAdmin, async (req, res) => {
  try {
    const { type } = req.query; // type: weekly, monthly, yearly
    const vendors = await VendorDetails.find({ isApproved: true });
    const data = aggregateByPeriod(vendors, type || 'weekly');
    // Format for chart: [{ label, revenue }]
    const chartData = Object.entries(data).map(([label, revenue]) => ({ label, revenue }));
    res.json(chartData);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// API: Get vendor revenue data
router.get('/vendor-revenue', verifyAdmin, async (req, res) => {
  try {
    const { type, range } = req.query; // type: all/wedding/parlor, range: all/month/week/today
    
    // Build filter for vendor type
    let typeFilter = {};
    if (type && type !== 'all') {
      typeFilter.type = type;
    }

    // Build date filter
    let dateFilter = {};
    if (range && range !== 'all') {
      const now = new Date();
      switch (range) {
        case 'today':
          dateFilter.createdAt = {
            $gte: new Date(now.setHours(0, 0, 0, 0)),
            $lte: new Date(now.setHours(23, 59, 59, 999))
          };
          break;
        case 'week':
          const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          dateFilter.createdAt = { $gte: weekAgo };
          break;
        case 'month':
          const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          dateFilter.createdAt = { $gte: monthAgo };
          break;
      }
    }

    // Get approved vendors with their details
    const vendors = await Vendor.aggregate([
      {
        $match: {
          isApproved: true,
          ...typeFilter
        }
      },
      {
        $lookup: {
          from: 'vendordetails',
          localField: 'email',
          foreignField: 'email',
          as: 'details'
        }
      },
      {
        $unwind: {
          path: '$details',
          preserveNullAndEmptyArrays: true
        }
      },
      {
        $match: dateFilter
      },
      {
        $addFields: {
          // Calculate mock revenue based on vendor data
          totalRevenue: {
            $multiply: [
              { $ifNull: ['$details.servicesOffered.length', 1] },
              { $add: [
                { $multiply: [{ $dayOfMonth: '$createdAt' }, 500] },
                { $cond: { if: { $eq: ['$type', 'wedding'] }, then: 15000, else: 8000 } }
              ]}
            ]
          },
          totalOrders: {
            $add: [
              { $multiply: [{ $dayOfMonth: '$createdAt' }, 2] },
              { $cond: { if: { $eq: ['$type', 'wedding'] }, then: 25, else: 15 } }
            ]
          }
        }
      },
      {
        $addFields: {
          totalCommission: { $multiply: ['$totalRevenue', 0.05] } // 5% commission
        }
      },
      {
        $project: {
          name: 1,
          email: 1,
          type: 1,
          status: { $ifNull: ['$status', 'active'] },
          city: '$details.city',
          profileImage: '$details.profileImage',
          totalRevenue: 1,
          totalOrders: 1,
          totalCommission: 1,
          createdAt: 1
        }
      },
      {
        $sort: { totalRevenue: -1 }
      }
    ]);

    // Calculate totals
    const totalRevenue = vendors.reduce((sum, vendor) => sum + (vendor.totalRevenue || 0), 0);
    const totalVendors = vendors.length;

    res.json({
      vendors,
      totalRevenue,
      totalVendors,
      filters: { type, range }
    });
  } catch (err) {
    console.error('Vendor revenue error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
