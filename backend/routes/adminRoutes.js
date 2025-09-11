const express = require('express');
const Vendor = require('../models/Vendor');
const VendorDetails = require('../models/VendorDetails');
const Category = require('../models/Category');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const dayjs = require('dayjs');
const router = express.Router();

// Reject vendor (set isRejected in both Vendor and VendorDetails, and isApproved false)
router.put('/reject/:id', async (req, res) => {
  try {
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
router.get('/vendors', async (req, res) => {
  try {
    const vendors = await Vendor.find();
    res.json(vendors);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Approve vendor (set isApproved in both Vendor and VendorDetails)
router.put('/approve/:id', async (req, res) => {
  try {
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
router.get('/revenue-chart', async (req, res) => {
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


// Category Routes
// storage for category images
const catStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    const dir = path.join(__dirname, '..', 'uploads', 'categories');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
const catFilter = (req, file, cb) => {
  const allowed = /jpeg|jpg|png|webp/;
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowed.test(ext)) cb(null, true); else cb(new Error('Only image files allowed'), false);
};
const catUpload = multer({ storage: catStorage, fileFilter: catFilter });

// Create category
router.post('/categories', catUpload.single('image'), async (req, res) => {
  try {
    const { name, subtitle = '', type } = req.body;
    if (!name || !type) return res.status(400).json({ message: 'name and type required' });
    const imageUrl = req.file ? `/uploads/categories/${req.file.filename}` : '';
    const doc = await Category.create({ name, subtitle, type, imageUrl });
    res.status(201).json(doc);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Category already exists for this type' });
    }
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// List categories by type
router.get('/categories/:type', async (req, res) => {
  try {
    const type = req.params.type.toLowerCase();
    if (!['product', 'service'].includes(type)) return res.status(400).json({ message: 'Invalid type' });
    const list = await Category.find({ type }).sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Update category
router.put('/categories/:id', catUpload.single('image'), async (req, res) => {
  try {
    const updates = {
      name: req.body.name,
      subtitle: req.body.subtitle,
    };
    if (req.file) updates.imageUrl = `/uploads/categories/${req.file.filename}`;
    const updated = await Category.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (!updated) return res.status(404).json({ message: 'Category not found' });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Delete category
router.delete('/categories/:id', async (req, res) => {
  try {
    const deleted = await Category.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Category not found' });
    res.json({ message: 'Category deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});




module.exports = router;
