
const express = require('express');
const Vendor = require('../models/Vendor');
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
const VendorDetails = require('../models/VendorDetails');
router.put('/approve/:id', async (req, res) => {
  try {
    // Approve in Vendor
    const vendor = await Vendor.findByIdAndUpdate(req.params.id, { isApproved: true }, { new: true });
    // Approve in VendorDetails (by email)
    if (vendor && vendor.email) {
      await VendorDetails.findOneAndUpdate({ email: vendor.email }, { isApproved: true, approvedAt: new Date() });
    }
    res.json({ message: 'Vendor approved' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
