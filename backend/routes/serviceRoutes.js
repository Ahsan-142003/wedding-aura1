const express = require('express');
const multer = require('multer');
const Service = require('../models/Service');
const router = express.Router();
const path = require('path');
const fs = require('fs');

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/services/');
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|webp/;
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowedTypes.test(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed!'), false);
  }
};

const upload = multer({ storage, fileFilter });


// In your services route file (where you have the /add endpoint)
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

      const coverImageUrl = coverImage ? `/uploads/services/${coverImage}` : '';
      const galleryUrls = galleryImages.map(fname => `/uploads/services/${fname}`);

      // Parse the slots data more carefully
      let commonDays = {};
      let commonSlots = [];
      let customDaySlots = {
        mon: [], tue: [], wed: [], thu: [], fri: [], sat: [], sun: []
      };

      try {
        commonDays = req.body.commonDays ? JSON.parse(req.body.commonDays) : {};
        commonSlots = req.body.commonSlots ? JSON.parse(req.body.commonSlots) : [];
        customDaySlots = req.body.customDaySlots ? JSON.parse(req.body.customDaySlots) : {
          mon: [], tue: [], wed: [], thu: [], fri: [], sat: [], sun: []
        };
      } catch (parseError) {
        console.error('Error parsing slots data:', parseError);
        return res.status(400).json({ error: 'Invalid slots data format' });
      }

      // Validate and clean the slots data (remove maxBookings)
      commonSlots = commonSlots.map(slot => ({
        time: slot.time || ''
      }));

      // Process custom day slots (remove maxBookings)
      for (const day in customDaySlots) {
        customDaySlots[day] = customDaySlots[day].map(slot => ({
          time: slot.time || ''
        }));
      }


      const newService = new Service({
        vendorId: req.body.vendorId,
        name: req.body.name,
        category: req.body.category,
        price: Number(req.body.price),
        duration: req.body.duration,
        description: req.body.description,
        location: req.body.location,
        image: coverImageUrl,
        gallery: galleryUrls,
        startDate: req.body.startDate,
        endDate: req.body.endDate,
        commonDays,
        commonSlots,
        customDaySlots
      });

      await newService.save();
      res.status(201).json(newService);
    } catch (error) {
      console.error('Error saving service:', error);
      res.status(500).json({ error: 'Failed to save service', details: error.message });
    }
  }
);




// Get all services for a specific vendor
router.get('/', async (req, res) => {
  try {
    const filter = req.query.vendorId ? { vendorId: req.query.vendorId } : {};
    const services = await Service.find(filter);
    res.json(services);
  } catch (err) {
    console.error('Error fetching services:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get all categories (move this above /:id to avoid CastError)
router.get('/categories', async (req, res) => {
  try {
    const categories = await Service.distinct('category');
    res.json(categories);
  } catch (err) {
    console.error('Error fetching categories:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get service by ID
router.get('/:id', async (req, res) => {
  try {
    const service = await Service.findById(req.params.id);
    if (!service) return res.status(404).json({ message: 'Service not found' });
    res.json(service);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update service by ID
router.put('/:id', upload.fields([
  { name: 'image', maxCount: 1 },
  { name: 'gallery', maxCount: 10 }
]), async (req, res) => {
  try {
    const serviceId = req.params.id;
    const service = await Service.findById(serviceId);
    if (!service) return res.status(404).json({ message: 'Service not found' });

    // Update basic fields
    service.name = req.body.name || service.name;
    service.category = req.body.category || service.category;
    service.price = req.body.price || service.price;
    service.duration = req.body.duration || service.duration;
    service.description = req.body.description || service.description;
    service.location = req.body.location || service.location;
    
    // Update schedule fields
    if (req.body.startDate) service.startDate = req.body.startDate;
    if (req.body.endDate) service.endDate = req.body.endDate;
    if (req.body.commonDays) service.commonDays = JSON.parse(req.body.commonDays);
    if (req.body.commonSlots) service.commonSlots = JSON.parse(req.body.commonSlots);
    if (req.body.customDaySlots) service.customDaySlots = JSON.parse(req.body.customDaySlots);

    // Update images
    if (req.files['image']) {
      service.image = '/uploads/services/' + req.files['image'][0].filename;
    }
    if (req.files['gallery']) {
      service.gallery = req.files['gallery'].map(file => '/uploads/services/' + file.filename);
    }

    await service.save();
    res.json({ message: 'Service updated successfully', service });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Delete service by ID
router.delete('/:id', async (req, res) => {
  try {
    const service = await Service.findByIdAndDelete(req.params.id);
    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }
    res.status(200).json({ message: 'Service deleted successfully' });
  } catch (error) {
    console.error('Error deleting service:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});


// Add this to your services routes (server-side)
router.get('/category/:category', async (req, res) => {
  try {
    const category = decodeURIComponent(req.params.category);
    const services = await Service.find({ category });
    res.json(services);
  } catch (err) {
    console.error('Error fetching services by category:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Apply sale to a service
router.put('/sale/:id', async (req, res) => {
  try {
    const serviceId = req.params.id;
    const { salePercentage, isOnSale } = req.body;
    const updated = await Service.findByIdAndUpdate(serviceId, {
      salePercentage: Number(salePercentage) || 0,
      isOnSale: !!isOnSale
    }, { new: true });
    if (!updated) return res.status(404).json({ message: 'Service not found' });
    res.json(updated);
  } catch (err) {
    console.error('Error applying sale to service:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Remove sale from a service
router.put('/remove-sale/:id', async (req, res) => {
  try {
    const serviceId = req.params.id;
    const updated = await Service.findByIdAndUpdate(serviceId, {
      salePercentage: 0,
      isOnSale: false
    }, { new: true });
    if (!updated) return res.status(404).json({ message: 'Service not found' });
    res.json({ message: 'Sale removed', service: updated });
  } catch (err) {
    console.error('Error removing sale from service:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;