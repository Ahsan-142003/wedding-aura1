const express = require('express');
const multer = require('multer');
const Rental = require('../models/Rental');
const router = express.Router();
const path = require('path');
const fs = require('fs');

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/rentals/');
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const fileFilter = (req, file, cb) => {
  // Allow all file types for uploads
  cb(null, true);
};

if (!fs.existsSync('uploads/rentals')) {
  fs.mkdirSync('uploads/rentals', { recursive: true });
}

const upload = multer({ storage, fileFilter });

// Create rental
router.post(
  '/add',
  upload.fields([
    { name: 'image', maxCount: 1 },
    { name: 'gallery', maxCount: 10 }
  ]),
  async (req, res) => {
    try {
      const coverImage = req.files['image'] ? req.files['image'][0].filename : null;
      const galleryImages = req.files['gallery'] ? req.files['gallery'].map(f => f.filename) : [];

      const coverImageUrl = coverImage ? `/uploads/rentals/${coverImage}` : '';
      const galleryUrls = galleryImages.map(fname => `/uploads/rentals/${fname}`);

      if (!coverImageUrl) return res.status(400).json({ error: 'Cover image required' });

      // Debug: log incoming body to help diagnose targetGender issues
      console.log('Create rental - req.body targetGender:', req.body && req.body.targetGender);
      // Whitelist fields coming from the Add Rental form to avoid storing unexpected fields
      const allowed = {
        vendorId: req.body.vendorId,
        name: req.body.name,
        category: req.body.category,
        price: Number(req.body.price),
        measurements: req.body.measurements,
        // use provided targetGender if present, otherwise fallback to default 'Both'
        targetGender: req.body.targetGender || 'Both',
        description: req.body.description,
        location: req.body.location,
        image: coverImageUrl,
        gallery: galleryUrls,
        stock: Number(req.body.stock || 0),
        maxRentalDuration: req.body.maxRentalDuration ? Number(req.body.maxRentalDuration) : null,
        colors: req.body.colors ? JSON.parse(req.body.colors) : []
      };

      const newRental = new Rental(allowed);

      await newRental.save();
      res.status(201).json(newRental);
    } catch (error) {
      console.error('Error saving rental:', error);
      res.status(500).json({ error: 'Failed to save rental', details: error.message });
    }
  }
);

// Fallback POST -> same as /add
router.post(
  '/',
  upload.fields([
    { name: 'image', maxCount: 1 },
    { name: 'gallery', maxCount: 10 }
  ]),
  async (req, res) => {
    try {
      const coverImage = req.files['image'] ? req.files['image'][0].filename : null;
      const galleryImages = req.files['gallery'] ? req.files['gallery'].map(f => f.filename) : [];

      const coverImageUrl = coverImage ? `/uploads/rentals/${coverImage}` : '';
      const galleryUrls = galleryImages.map(fname => `/uploads/rentals/${fname}`);

      if (!coverImageUrl) return res.status(400).json({ error: 'Cover image required' });

      // Debug: log incoming body to help diagnose targetGender issues (fallback POST)
      console.log('Fallback create rental - req.body targetGender:', req.body && req.body.targetGender);
      // Whitelist fields for fallback POST as well
      const allowed = {
        vendorId: req.body.vendorId,
        name: req.body.name,
        category: req.body.category,
        price: Number(req.body.price),
        measurements: req.body.measurements,
        targetGender: req.body.targetGender || 'Both',
        description: req.body.description,
        location: req.body.location,
        image: coverImageUrl,
        gallery: galleryUrls,
        stock: Number(req.body.stock || 0),
        maxRentalDuration: req.body.maxRentalDuration ? Number(req.body.maxRentalDuration) : null,
        colors: req.body.colors ? JSON.parse(req.body.colors) : []
      };

      const newRental = new Rental(allowed);

      await newRental.save();
      res.status(201).json(newRental);
    } catch (error) {
      console.error('Error saving rental:', error);
      res.status(500).json({ error: 'Failed to save rental', details: error.message });
    }
  }
);

// Get rentals (optionally by vendorId)
router.get('/', async (req, res) => {
  try {
    const filter = req.query.vendorId ? { vendorId: req.query.vendorId } : {};
    const rentals = await Rental.find(filter);
    res.json(rentals);
  } catch (err) {
    console.error('Error fetching rentals:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get rental by ID
router.get('/:id', async (req, res) => {
  try {
    const rental = await Rental.findById(req.params.id);
    if (!rental) return res.status(404).json({ message: 'Rental not found' });
    res.json(rental);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update rental
router.put('/:id', upload.fields([
  { name: 'image', maxCount: 1 },
  { name: 'gallery', maxCount: 10 }
]), async (req, res) => {
  try {
    const rentalId = req.params.id;
    const rental = await Rental.findById(rentalId);
    if (!rental) return res.status(404).json({ message: 'Rental not found' });

  // Only update allowed fields from the form
  const allowedUpdates = {};
  if (req.body.name !== undefined) allowedUpdates.name = req.body.name;
  if (req.body.category !== undefined) allowedUpdates.category = req.body.category;
  if (req.body.price !== undefined) allowedUpdates.price = Number(req.body.price);
  if (req.body.description !== undefined) allowedUpdates.description = req.body.description;
  if (req.body.measurements !== undefined) allowedUpdates.measurements = req.body.measurements;
  if (req.body.targetGender !== undefined) {
    // defensive: ensure it's a string and one of allowed values
    const tg = String(req.body.targetGender);
    allowedUpdates.targetGender = tg;
  }
  if (req.body.location !== undefined) allowedUpdates.location = req.body.location;
  if (req.body.stock !== undefined) allowedUpdates.stock = Number(req.body.stock);
  if (req.body.maxRentalDuration !== undefined) allowedUpdates.maxRentalDuration = req.body.maxRentalDuration ? Number(req.body.maxRentalDuration) : null;
  if (req.body.colors !== undefined) {
    allowedUpdates.colors = req.body.colors ? JSON.parse(req.body.colors) : [];
  }

  Object.assign(rental, allowedUpdates);

    if (req.files['image']) {
      rental.image = '/uploads/rentals/' + req.files['image'][0].filename;
    } else if (req.body.removeImage === 'true') {
      rental.image = '';
    }
    if (req.files['gallery'] && req.files['gallery'].length > 0) {
      rental.gallery = req.files['gallery'].map(file => '/uploads/rentals/' + file.filename);
    } else if (req.body.retainGallery) {
      try {
        const retain = JSON.parse(req.body.retainGallery);
        if (Array.isArray(retain)) rental.gallery = retain;
      } catch (e) {
        console.warn('Failed to parse retainGallery', e.message);
      }
    }

    await rental.save();
    res.json({ message: 'Rental updated successfully', rental });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Delete rental
router.delete('/:id', async (req, res) => {
  try {
    const rental = await Rental.findByIdAndDelete(req.params.id);
    if (!rental) return res.status(404).json({ message: 'Rental not found' });
    res.status(200).json({ message: 'Rental deleted successfully' });
  } catch (error) {
    console.error('Error deleting rental:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get rentals by category
router.get('/category/:category', async (req, res) => {
  try {
    const category = decodeURIComponent(req.params.category);
    const rentals = await Rental.find({ category });
    res.json(rentals);
  } catch (err) {
    console.error('Error fetching rentals by category:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Apply sale to rental product
router.put('/sale/:id', async (req, res) => {
  try {
    const { salePercentage, isOnSale } = req.body;
    
    if (salePercentage < 0 || salePercentage > 100) {
      return res.status(400).json({ message: 'Sale percentage must be between 0 and 100' });
    }

    const rental = await Rental.findById(req.params.id);
    if (!rental) return res.status(404).json({ message: 'Rental not found' });

    rental.salePercentage = Number(salePercentage);
    rental.isOnSale = isOnSale !== undefined ? isOnSale : salePercentage > 0;

    await rental.save();
    res.json({ message: 'Sale applied successfully', rental });
  } catch (error) {
    console.error('Error applying sale:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Remove sale from rental product
router.put('/remove-sale/:id', async (req, res) => {
  try {
    const rental = await Rental.findById(req.params.id);
    if (!rental) return res.status(404).json({ message: 'Rental not found' });

    rental.salePercentage = 0;
    rental.isOnSale = false;

    await rental.save();
    res.json({ message: 'Sale removed successfully', rental });
  } catch (error) {
    console.error('Error removing sale:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
