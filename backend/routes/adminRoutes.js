const express = require('express');
const Vendor = require('../models/Vendor');
const router = express.Router();

// Get all vendors
router.get('/vendors', async (req, res) => {
  try {
    const vendors = await Vendor.find();
    res.json(vendors);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Approve vendor
router.put('/approve/:id', async (req, res) => {
  try {
    await Vendor.findByIdAndUpdate(req.params.id, { isApproved: true });
    res.json({ message: 'Vendor approved' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
