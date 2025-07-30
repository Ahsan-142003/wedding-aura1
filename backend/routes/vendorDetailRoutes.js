const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const VendorDetails = require('../models/VendorDetails');

// Multer setup for image storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/'); // folder must exist
  },
  filename: function (req, file, cb) {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});

const upload = multer({ storage: storage });

// Route: POST /api/vendor/details/upload
router.post('/details/upload', upload.fields([
  { name: 'cnicFront', maxCount: 1 },
  { name: 'cnicBack', maxCount: 1 },
  { name: 'profilePicture', maxCount: 1 },
  { name: 'coverImage', maxCount: 1 }
]), async (req, res) => {
  try {
    const {
      fullName, email, phone, role,
      cnicNumber, shopName, address, city, description
    } = req.body;

    const newVendor = new VendorDetails({
      fullName,
      email,
      phone,
      role,
      cnicNumber,
      cnicFront: req.files.cnicFront?.[0].filename || '',
      cnicBack: req.files.cnicBack?.[0].filename || '',
      profilePicture: req.files.profilePicture?.[0].filename || '',
      coverImage: req.files.coverImage?.[0].filename || '',
      shopName,
      address,
      city,
      description
    });

    await newVendor.save();
    res.status(201).json({ message: 'Vendor details submitted successfully.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error while uploading vendor details.' });
  }
});

module.exports = router;
