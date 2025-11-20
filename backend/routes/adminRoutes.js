const express = require('express');
const router = express.Router();
const Admin = require('../models/Admin');
const Vendor = require('../models/Vendor');
const VendorDetails = require('../models/VendorDetails');
// Category endpoints moved to routes/categoryRoutes.js
const dayjs = require('dayjs');
const jwt = require('jsonwebtoken');
const { verifyAdmin, JWT_SECRET } = require('../middleware/auth');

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





module.exports = router;
