
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const VendorDetails = require('../models/VendorDetails');
const Vendor = require('../models/Vendor');
const fs = require('fs');

// Route: POST /api/vendor/details/submit
router.post('/details/submit', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email is required' });
    const vendorDetails = await VendorDetails.findOne({ email });
    if (!vendorDetails) return res.status(404).json({ error: 'Vendor details not found' });
    vendorDetails.isSubmitted = true;
    await vendorDetails.save();
    res.json({ success: true, message: 'Vendor details submitted for approval.' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Route: GET /api/vendor/details/:email
router.get('/details/:email', async (req, res) => {
  try {
    const details = await VendorDetails.findOne({ email: req.params.email });
    if (!details) return res.status(404).json({ error: 'Vendor details not found' });
    res.json(details);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Ensure uploads directories exist
const uploadDir = path.join(__dirname, '../uploads/vendorProfiles');
const paymentDir = path.join(__dirname, '../uploads/vendorPayments');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}
if (!fs.existsSync(paymentDir)) {
  fs.mkdirSync(paymentDir, { recursive: true });
}

// Multer setup for image storage (profile/cnic)
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    // Save paymentProof in vendorPayments, others in vendorProfiles
    if (file.fieldname === 'paymentProof') {
      cb(null, paymentDir);
    } else {
      cb(null, uploadDir);
    }
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  }
});

// Route: POST /api/vendor/details/upload
router.post('/details/upload', upload.fields([
  { name: 'cnicFront', maxCount: 1 },
  { name: 'cnicBack', maxCount: 1 },
  { name: 'profilePicture', maxCount: 1 },
  { name: 'paymentProof', maxCount: 1 }
]), async (req, res) => {
  try {
    // Validate required fields
    const requiredFields = [
      'firstName','lastName', 'email', 'phone', 'role',
      'cnicNumber', 'cnicIssueDate', 'cnicExpiryDate',
      'dob', 'gender', 'shopName', 'address', 'city',
      'transactionId', 'bankName', 'accountOwner'
    ];
    
    const missingFields = requiredFields.filter(field => !req.body[field]);
    if (missingFields.length > 0) {
      return res.status(400).json({ 
        error: 'Missing required fields',
        missingFields: missingFields 
      });
    }

    // Check if vendor details already exist for this email
    let vendorDetails = await VendorDetails.findOne({ email: req.body.email });

    // Validate required files only if not already present in DB
    if (!vendorDetails) {
      if (!req.files?.cnicFront || !req.files?.cnicBack) {
        return res.status(400).json({ 
          error: 'CNIC front and back images are required' 
        });
      }
    }

    // CNIC uniqueness check (must not match any other vendor's CNIC)
    const existingCnic = await VendorDetails.findOne({ cnicNumber: req.body.cnicNumber, email: { $ne: req.body.email } });
    if (existingCnic) {
      return res.status(400).json({
        error: 'This CNIC number is already in use by another vendor.'
      });
    }

    // Transaction ID validation
    const trx = req.body.transactionId || '';
    if (trx.length < 10 || trx.length > 20) {
      return res.status(400).json({ error: 'Transaction ID must be between 10 and 20 characters.' });
    }
    if (!/^[a-zA-Z0-9]+$/.test(trx)) {
      return res.status(400).json({ error: 'Transaction ID must contain only letters and numbers.' });
    }
    // Transaction ID uniqueness check (must not match any other vendor's transactionId)
    const existingTrx = await VendorDetails.findOne({ transactionId: trx, email: { $ne: req.body.email } });
    if (existingTrx) {
      return res.status(400).json({ error: 'This Transaction ID is already in use by another vendor.' });
    }

    // Prepare vendor details object
    const vendorData = {
      firstName: req.body.firstName,
      lastName: req.body.lastName,
      email: req.body.email,
      phone: req.body.phone,
      role: req.body.role,
      cnicNumber: req.body.cnicNumber,
      cnicIssueDate: req.body.cnicIssueDate,
      cnicExpiryDate: req.body.cnicExpiryDate,
      dob: req.body.dob,
      gender: req.body.gender,
      shopName: req.body.shopName,
      address: req.body.address,
      city: req.body.city,
      description: req.body.description || '',
      cnicFront: req.files?.cnicFront?.[0]?.filename || (vendorDetails ? vendorDetails.cnicFront : undefined),
      cnicBack: req.files?.cnicBack?.[0]?.filename || (vendorDetails ? vendorDetails.cnicBack : undefined),
      profilePicture: req.files?.profilePicture?.[0]?.filename || (vendorDetails ? vendorDetails.profilePicture : null),
      paymentProof: req.files?.paymentProof?.[0]?.filename || (vendorDetails ? vendorDetails.paymentProof : undefined),
      transactionId: req.body.transactionId,
      bankName: req.body.bankName,
      accountOwner: req.body.accountOwner,
      // If not submitted, keep as false. If already submitted, preserve true.
      isSubmitted: vendorDetails ? vendorDetails.isSubmitted : false
    };

    const vendor1 = {
      
      firstName: req.body.firstName,
      lastName: req.body.lastName,
      email: req.body.email,
      phone: req.body.phone,
      role: req.body.role,

      
    };



    // Check if vendor exists for this email
    let vendorExists = await Vendor.findOne({ email: req.body.email });


    if (vendorDetails) {
      // Update existing record
      Object.assign(vendorDetails, vendorData);
      // Strict check: after merging, images must not be missing
      if (!vendorDetails.cnicFront || !vendorDetails.cnicBack) {
        return res.status(400).json({
          error: 'CNIC front and back images are required'
        });
      }
      await vendorDetails.save();

      // Also update Vendor basic info
      if (vendorExists) {
        vendorExists.firstName = req.body.firstName;
        vendorExists.lastName = req.body.lastName;
        vendorExists.email = req.body.email;
        vendorExists.phone = req.body.phone;
        vendorExists.role = req.body.role;
        await vendorExists.save();
      }

      return res.status(200).json({
        success: true,
        message: 'Vendor details updated successfully.',
        vendor: vendorDetails
      });
    } else {
      // Create new record
      const newVendor = new VendorDetails(vendorData);
      await newVendor.save();
      return res.status(201).json({
        success: true,
        message: 'Vendor details submitted successfully.',
        vendor: newVendor
      });
    }

  } catch (err) {
    console.error('Error saving vendor details:', err);
    // Clean up uploaded files if error occurs
    if (req.files) {
      Object.entries(req.files).forEach(([field, files]) => {
        files.forEach(file => {
          const dir = field === 'paymentProof' ? paymentDir : uploadDir;
          fs.unlink(path.join(dir, file.filename), () => {});
        });
      });
    }
    res.status(500).json({ 
      success: false,
      error: 'Server error while uploading vendor details.',
      details: err.message 
    });
  }
});

module.exports = router;