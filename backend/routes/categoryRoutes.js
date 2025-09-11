const express = require('express');
const Category = require('../models/Category');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const router = express.Router();

// storage for category images
const catStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    const dir = path.join(__dirname, '..', 'uploads', 'categories');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const catFilter = (req, file, cb) => {
  const allowed = /jpeg|jpg|png|webp/;
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowed.test(ext)) cb(null, true); else cb(new Error('Only image files allowed'), false);
};

const catUpload = multer({ storage: catStorage, fileFilter: catFilter });

// Create category (all fields required)
router.post('/categories', catUpload.single('image'), async (req, res) => {
  try {
    const name = (req.body.name || '').trim();
    const subtitle = (req.body.subtitle || '').trim();
    const type = (req.body.type || '').trim().toLowerCase();

    if (!name || !subtitle || !type) {
      return res.status(400).json({ message: 'name, subtitle and type are required' });
    }
    if (!['product', 'service'].includes(type)) {
      return res.status(400).json({ message: 'Invalid type. Must be product or service' });
    }
    if (!req.file) {
      return res.status(400).json({ message: 'Image is required' });
    }

    const imageUrl = `/uploads/categories/${req.file.filename}`;
    const doc = await Category.create({ name, subtitle, type, imageUrl });
    res.status(201).json(doc);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Category already exists for this type' });
    }
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// List categories by type
router.get('/categories/:type', async (req, res) => {
  try {
    const type = req.params.type.toLowerCase();
    if (!['product', 'service'].includes(type)) return res.status(400).json({ message: 'Invalid type' });
    const list = await Category.find({ type }).sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Update category
router.put('/categories/:id', catUpload.single('image'), async (req, res) => {
  try {
    const name = (req.body.name || '').trim();
    const subtitle = (req.body.subtitle || '').trim();
    if (!name || !subtitle) {
      return res.status(400).json({ message: 'name and subtitle are required' });
    }

    const updates = { name, subtitle };
    if (req.file) updates.imageUrl = `/uploads/categories/${req.file.filename}`;

    const updated = await Category.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(404).json({ message: 'Category not found' });
    res.json(updated);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Category already exists for this type' });
    }
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Delete category
router.delete('/categories/:id', async (req, res) => {
  try {
    const deleted = await Category.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Category not found' });
    res.json({ message: 'Category deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
