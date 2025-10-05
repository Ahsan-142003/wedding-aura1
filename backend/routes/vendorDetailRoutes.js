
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

    // Enforce full required fields + images at submission time
    const requiredFields = [
      'firstName','lastName','email','phone','role',
      'cnicNumber','cnicIssueDate','cnicExpiryDate',
      'dob','gender','shopName','address','city',
      'transactionId','bankName','accountOwner'
    ];
    const missingFields = requiredFields.filter(f => !vendorDetails[f]);
    const missingImages = [];
    if (!vendorDetails.cnicFront) missingImages.push('cnicFront');
    if (!vendorDetails.cnicBack) missingImages.push('cnicBack');
    if (!vendorDetails.paymentProof) missingImages.push('paymentProof');
    if (missingFields.length || missingImages.length) {
      return res.status(400).json({
        error: 'All fields are required before submission.',
        missingFields,
        missingImages
      });
    }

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

    // Build dynamic URLs for each stored image and intelligently detect paymentProof folder
    const baseUrl = `${req.protocol}://${req.get('host')}`; // e.g., http://localhost:5000
    const uploadsRoot = path.join(__dirname, '../uploads');

    const toUrl = (folder, file) => file ? `${baseUrl}/uploads/${folder}/${file}` : '';

    // Determine in which folder paymentProof actually resides (vendorPayments OR vendorProfiles fallback)
    let paymentProofFolder = '';
    if (details.paymentProof) {
      if (fs.existsSync(path.join(uploadsRoot, 'vendorPayments', details.paymentProof))) {
        paymentProofFolder = 'vendorPayments';
      } else if (fs.existsSync(path.join(uploadsRoot, 'vendorProfiles', details.paymentProof))) {
        paymentProofFolder = 'vendorProfiles';
      } else {
        paymentProofFolder = 'vendorPayments'; // default expected
      }
    }

    const response = {
      ...details.toObject(),
      imageUrls: {
        cnicFront: toUrl('vendorProfiles', details.cnicFront),
        cnicBack: toUrl('vendorProfiles', details.cnicBack),
        profilePicture: toUrl('vendorProfiles', details.profilePicture),
        paymentProof: details.paymentProof ? toUrl(paymentProofFolder, details.paymentProof) : ''
      },
      paymentProofFolder // expose chosen folder if frontend wants raw folder info
    };

    res.json(response);
  } catch (err) {
    console.error('Error fetching vendor details:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Route: GET /api/vendor/details/id/:id  -> fetch vendor details by VendorDetails._id
router.get('/details/id/:id', async (req, res) => {
  try {
    const details = await VendorDetails.findById(req.params.id);
    if (!details) return res.status(404).json({ error: 'Vendor details not found' });

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const uploadsRoot = path.join(__dirname, '../uploads');
    const toUrl = (folder, file) => file ? `${baseUrl}/uploads/${folder}/${file}` : '';

    let paymentProofFolder = '';
    if (details.paymentProof) {
      if (fs.existsSync(path.join(uploadsRoot, 'vendorPayments', details.paymentProof))) {
        paymentProofFolder = 'vendorPayments';
      } else if (fs.existsSync(path.join(uploadsRoot, 'vendorProfiles', details.paymentProof))) {
        paymentProofFolder = 'vendorProfiles';
      } else {
        paymentProofFolder = 'vendorPayments';
      }
    }

    const response = {
      ...details.toObject(),
      imageUrls: {
        cnicFront: toUrl('vendorProfiles', details.cnicFront),
        cnicBack: toUrl('vendorProfiles', details.cnicBack),
        profilePicture: toUrl('vendorProfiles', details.profilePicture),
        paymentProof: details.paymentProof ? toUrl(paymentProofFolder, details.paymentProof) : ''
      },
      paymentProofFolder
    };

    res.json(response);
  } catch (err) {
    console.error('Error fetching vendor details by id:', err);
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
    const isDraft = req.body.draft === 'true';
    // Validate required fields only if NOT draft
    if (!isDraft) {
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
    }

    // Check if vendor details already exist for this email
    let vendorDetails = await VendorDetails.findOne({ email: req.body.email });

    // For draft also enforce paymentProof presence (new requirement)
    if (isDraft) {
      const hasExistingPaymentProof = vendorDetails && vendorDetails.paymentProof;
      const newPaymentProof = req.files?.paymentProof?.[0];
      if (!hasExistingPaymentProof && !newPaymentProof) {
        return res.status(400).json({
          error: 'Payment proof image is required (even for draft).',
          missingFields: ['paymentProof']
        });
      }
    }

    // Validate required files only if not already present in DB
    if (!isDraft) {
      if (!vendorDetails) {
        if (!req.files?.cnicFront || !req.files?.cnicBack) {
          return res.status(400).json({ 
            error: 'CNIC front and back images are required' 
          });
        }
      }
    }

    // CNIC uniqueness check (must not match any other vendor's CNIC) -- always check, even for draft
    if (req.body.cnicNumber) {
      const existingCnic = await VendorDetails.findOne({ cnicNumber: req.body.cnicNumber, email: { $ne: req.body.email } });
      if (existingCnic) {
        return res.status(400).json({
          error: 'This CNIC number is already in use by another vendor.'
        });
      }
    }

    // Transaction ID validation (always check, even for draft)
    const trx = req.body.transactionId || '';
    if (trx.length < 10 || trx.length > 20) {
      return res.status(400).json({ error: 'Transaction ID must be between 10 and 20 characters.' });
    }
    if (!/^[a-zA-Z0-9]+$/.test(trx)) {
      return res.status(400).json({ error: 'Transaction ID must contain only letters and numbers.' });
    }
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
      if (!isDraft) {
    if (!vendorDetails.cnicFront || !vendorDetails.cnicBack || !vendorDetails.paymentProof) {
          return res.status(400).json({
      error: 'CNIC front, back, and payment proof images are required'
          });
        }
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
        draft: isDraft,
        message: isDraft ? 'Draft saved successfully.' : 'Vendor details updated successfully.',
        vendor: vendorDetails
      });
    } else {
      // Create new record
      const newVendor = new VendorDetails(vendorData);
      await newVendor.save();
      return res.status(201).json({
        success: true,
        draft: isDraft,
        message: isDraft ? 'Draft saved successfully.' : 'Vendor details submitted successfully.',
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