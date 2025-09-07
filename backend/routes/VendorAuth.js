
const express = require('express');
const router = express.Router();
const Vendor = require('../models/Vendor'); // Vendor model
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const VendorDetails = require('../models/VendorDetails');


// GET /api/vendor/email/:email
router.get('/email/:email', async (req, res) => {
  try {
    const vendor = await Vendor.findOne({ email: req.params.email }).select('-password');
    if (!vendor) return res.status(404).json({ error: 'Vendor not found' });
    res.json({ vendor });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});


// POST /api/vendor/signup
router.post('/signup', async (req, res) => {
  try {
    const { firstName, lastName, email, phone, password, role } = req.body;

    // Check for existing email
    const existingEmail = await Vendor.findOne({ email });
    if (existingEmail) {
      return res.status(400).json({ message: 'Email already exists' });
    }
    // Check for existing phone
    const existingPhone = await Vendor.findOne({ phone });
    if (existingPhone) {
      return res.status(400).json({ message: 'Phone number already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newVendor = new Vendor({
      firstName,
      lastName,
      email,
      phone,
      password: hashedPassword,
      role
    });

    await newVendor.save();

    res.status(201).json({ message: 'Vendor registered successfully' });
  } catch (err) {
    // Handle duplicate key error from MongoDB
    if (err.code === 11000) {
      const field = Object.keys(err.keyValue)[0];
      return res.status(400).json({ message: `${field.charAt(0).toUpperCase() + field.slice(1)} already exists` });
    }
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/vendor/:id
router.get('/:id', async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.id).select('-password');
    if (!vendor) return res.status(404).json({ error: 'Vendor not found' });
    res.json(vendor);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/vendor/login
router.post('/login', async (req, res) => {
  const { phone, password } = req.body;

  try {
    const vendor = await Vendor.findOne({ phone });
    if (!vendor) {
      return res.status(400).json({ error: 'Invalid phone number' });
    }

    const isMatch = await bcrypt.compare(password, vendor.password);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid password' });
    }


    const token = jwt.sign(
      { id: vendor._id, role: vendor.role },
      'your_jwt_secret', // Use process.env.JWT_SECRET in production
      { expiresIn: '7d' }
    );

    // Fetch all vendor details from VendorDetails
    const vendorDetails = await VendorDetails.findOne({ email: vendor.email });
    if (!vendorDetails) {
      return res.status(400).json({ error: 'Vendor details not found. Please complete your profile.' });
    }

    res.json({ token, vendor: vendorDetails });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
