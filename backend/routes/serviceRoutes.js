const express = require('express');
const multer = require('multer');
const Service = require('../models/Service');
const router = express.Router();
const path = require('path');
const fs = require('fs');

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/');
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

// Add new service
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

      const coverImageUrl = coverImage ? `/uploads/${coverImage}` : '';
      const galleryUrls = galleryImages.map(fname => `/uploads/${fname}`);

      // Parse schedule data
      const scheduleType = req.body.scheduleType;
      let weeklySchedule, dateRange;

      if (scheduleType === 'weekly') {
        weeklySchedule = {
          days: JSON.parse(req.body.weeklyScheduleDays),
          commonSlots: JSON.parse(req.body.weeklyScheduleCommonSlots)
        };
      } else {
        dateRange = {
          startDate: req.body.startDate,
          endDate: req.body.endDate,
          days: JSON.parse(req.body.dateRangeDays),
          commonSlots: JSON.parse(req.body.dateRangeCommonSlots)
        };
      }

      const newService = new Service({
        name: req.body.name,
        category: req.body.category,
        price: Number(req.body.price),
        duration: req.body.duration,
        description: req.body.description,
        location: req.body.location,
        image: coverImageUrl,
        gallery: galleryUrls,
        scheduleType: scheduleType,
        weeklySchedule: weeklySchedule,
        dateRange: dateRange
      });

      await newService.save();
      res.status(201).json(newService);
    } catch (error) {
      console.error('Error saving service:', error);
      res.status(500).json({ error: 'Failed to save service', details: error.message });
    }
  }
);

// Get all services
router.get('/', async (req, res) => {
  try {
    const services = await Service.find({});
    res.json(services);
  } catch (err) {
    console.error('Error fetching services:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get services by category
router.get('/category/:category', async (req, res) => {
  try {
    const category = req.params.category;
    const services = await Service.find({ category });
    res.status(200).json(services);
  } catch (error) {
    console.error('Error fetching services by category:', error);
    res.status(500).json({ message: 'Server error' });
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
    service.scheduleType = req.body.scheduleType || service.scheduleType;

    // Update schedule data
    if (req.body.scheduleType === 'weekly') {
      service.weeklySchedule = {
        days: JSON.parse(req.body.weeklyScheduleDays),
        commonSlots: JSON.parse(req.body.weeklyScheduleCommonSlots)
      };
      service.dateRange = undefined;
    } else {
      service.dateRange = {
        startDate: req.body.startDate,
        endDate: req.body.endDate,
        days: JSON.parse(req.body.dateRangeDays),
        commonSlots: JSON.parse(req.body.dateRangeCommonSlots)
      };
      service.weeklySchedule = undefined;
    }

    // Update images if new files uploaded
    if (req.files['image']) {
      service.image = '/uploads/' + req.files['image'][0].filename;
    }
    if (req.files['gallery']) {
      service.gallery = req.files['gallery'].map(file => '/uploads/' + file.filename);
    }

    await service.save();
    res.json({ message: 'Service updated successfully', service });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// DELETE service by ID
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

module.exports = router;s