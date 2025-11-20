
const express = require('express');
const router = express.Router();
const Vendor = require('../models/Vendor'); // Vendor model
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const VendorDetails = require('../models/VendorDetails');
const { generateOTP, sendOTPEmail } = require('../utils/emailService');

// Ensure we always send up-to-date approval flags/status to frontend
const buildVendorPayload = (vendorDoc, detailsDoc) => {
  if (!detailsDoc) return null;
  const data = detailsDoc.toObject();
  data.isApproved = vendorDoc.isApproved;
  data.isRejected = vendorDoc.isRejected;
  data.status = vendorDoc.isApproved ? 'Approved' : (vendorDoc.isRejected ? 'Rejected' : 'Pending');
  data.role = vendorDoc.role;
  data.phone = vendorDoc.phone;
  data.email = vendorDoc.email;
  data.vendorId = vendorDoc._id;
  return data;
};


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

    const vendorPayload = buildVendorPayload(vendor, vendorDetails);
    res.json({ token, vendor: vendorPayload });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Send OTP to vendor's email
router.post('/send-otp', async (req, res) => {
  const { email } = req.body;

  try {
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    // Check if vendor exists
    const vendor = await Vendor.findOne({ email });
    if (!vendor) {
      return res.status(404).json({ error: 'Vendor not found with this email' });
    }

    // Generate OTP
    const otp = generateOTP();
    
    // Set OTP expiry to 10 minutes from now
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000);
    
    // Save OTP to database
    vendor.otp = otp;
    vendor.otpExpiry = otpExpiry;
    await vendor.save();

    // Send OTP via email
    const vendorName = `${vendor.firstName} ${vendor.lastName}`;
    const emailResult = await sendOTPEmail(email, otp, vendorName);
    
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

// Verify OTP and login vendor
router.post('/verify-otp', async (req, res) => {
  const { email, otp } = req.body;

  try {
    if (!email || !otp) {
      return res.status(400).json({ error: 'Email and OTP are required' });
    }

    // Find vendor
    const vendor = await Vendor.findOne({ email });
    if (!vendor) {
      return res.status(404).json({ error: 'Vendor not found' });
    }

    // Check if OTP exists
    if (!vendor.otp || !vendor.otpExpiry) {
      return res.status(400).json({ error: 'No OTP request found. Please request a new OTP' });
    }

    // Check if OTP has expired
    if (new Date() > vendor.otpExpiry) {
      // Clear expired OTP
      vendor.otp = null;
      vendor.otpExpiry = null;
      await vendor.save();
      return res.status(400).json({ error: 'OTP has expired. Please request a new OTP' });
    }

    // Verify OTP
    if (vendor.otp !== otp) {
      return res.status(401).json({ error: 'Invalid OTP' });
    }

    // OTP is valid - clear it and generate token
    vendor.otp = null;
    vendor.otpExpiry = null;
    await vendor.save();

    // Generate JWT token
    const token = jwt.sign(
      { id: vendor._id, role: vendor.role },
      'your_jwt_secret', // Use process.env.JWT_SECRET in production
      { expiresIn: '7d' }
    );

    // Fetch vendor details
    const vendorDetails = await VendorDetails.findOne({ email: vendor.email });
    const vendorPayload = vendorDetails ? buildVendorPayload(vendor, vendorDetails) : vendor;

    res.status(200).json({ 
      message: 'OTP verified successfully',
      token: token,
      vendor: vendorPayload
    });
  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({ error: 'Server error during OTP verification' });
  }
});

// Request OTP for password change (requires existing password)
router.post('/password/request-otp', async (req, res) => {
  const { email, currentPassword } = req.body;

  try {
    if (!email || !currentPassword) {
      return res.status(400).json({ error: 'Email and current password are required' });
    }

    const vendor = await Vendor.findOne({ email });
    if (!vendor) {
      return res.status(404).json({ error: 'Vendor not found with this email' });
    }

    const isMatch = await bcrypt.compare(currentPassword, vendor.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    const otp = generateOTP();
    vendor.otp = otp;
    vendor.otpExpiry = new Date(Date.now() + 10 * 60 * 1000);
    await vendor.save();

    const vendorName = `${vendor.firstName} ${vendor.lastName}`.trim() || 'Vendor';
    const emailResult = await sendOTPEmail(email, otp, vendorName);

    if (emailResult.success) {
      return res.status(200).json({ message: 'OTP sent to your registered email' });
    }

    return res.status(500).json({ error: 'Unable to send OTP email. Please try again.' });
  } catch (error) {
    console.error('Password change OTP error:', error);
    res.status(500).json({ error: 'Server error while sending OTP' });
  }
});

// Confirm password change using OTP
router.post('/password/confirm', async (req, res) => {
  const { email, otp, newPassword } = req.body;

  try {
    if (!email || !otp || !newPassword) {
      return res.status(400).json({ error: 'Email, OTP, and new password are required' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }

    const vendor = await Vendor.findOne({ email });
    if (!vendor) {
      return res.status(404).json({ error: 'Vendor not found' });
    }

    if (!vendor.otp || !vendor.otpExpiry) {
      return res.status(400).json({ error: 'No OTP request found. Please request a new OTP.' });
    }

    if (new Date() > vendor.otpExpiry) {
      vendor.otp = null;
      vendor.otpExpiry = null;
      await vendor.save();
      return res.status(400).json({ error: 'OTP has expired. Please request a new OTP.' });
    }

    if (vendor.otp !== otp) {
      return res.status(401).json({ error: 'Invalid OTP' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    vendor.password = hashedPassword;
    vendor.otp = null;
    vendor.otpExpiry = null;
    await vendor.save();

    res.status(200).json({ message: 'Password updated successfully' });
  } catch (error) {
    console.error('Password change confirm error:', error);
    res.status(500).json({ error: 'Server error while updating password' });
  }
});

module.exports = router;
