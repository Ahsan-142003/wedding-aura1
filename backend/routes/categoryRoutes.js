
const express = require('express');
const Category = require('../models/Category');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const router = express.Router();

// GET /categories/random-mixed
// Returns: [{ _id, name, imageUrl }], random mix of product & service categories (2-10)

// GET /categories/random-mixed
// Returns: [{ _id, name, imageUrl }], random mix of product & service categories (2-10)



// storage for category images
const catStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    const dir = path.join(__dirname, '..', 'uploads', 'categories');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: function (req, file, cb) {
  const cleanName = file.originalname.replace(/\s+/g, '').replace(/'/g, '');
  cb(null, Date.now() + '-' + cleanName);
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

    console.log(`[categoryRoutes] POST /categories called - name=${name} type=${type} file=${req.file ? req.file.originalname : 'none'}`);

    if (!name || !subtitle || !type) {
      return res.status(400).json({ message: 'name, subtitle and type are required' });
    }
    if (!['product', 'service', 'rental', 'customize'].includes(type)) {
      return res.status(400).json({ message: 'Invalid type. Must be product, service, rental or customize' });
    }
    if (!req.file) {
      return res.status(400).json({ message: 'Image is required' });
    }

  const fileNameClean = req.file.filename.replace(/\s+/g, '').replace(/'/g, '');
  const imageUrl = `/uploads/categories/${fileNameClean}`;
    const doc = await Category.create({ name, subtitle, type, imageUrl });
    res.status(201).json(doc);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Category already exists for this type' });
    }
    console.error('[categoryRoutes] Error in POST /categories:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ...existing code...

// Update category
router.put('/categories/:id', catUpload.single('image'), async (req, res) => {
  try {
    const name = (req.body.name || '').trim();
    const subtitle = (req.body.subtitle || '').trim();
    if (!name || !subtitle) {
      return res.status(400).json({ message: 'name and subtitle are required' });
    }

    const updates = { name, subtitle };
    if (req.file) {
      const fileNameClean = req.file.filename.replace(/\s+/g, '').replace(/'/g, '');
      updates.imageUrl = `/uploads/categories/${fileNameClean}`;
    }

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

// Public: service categories with service counts (for parlor / customer side)
// Returns: [{ _id, name, subtitle, imageUrl, count }]
router.get('/public/service-categories-with-count', async (req, res) => {
  try {
    // Fetch service categories
    const serviceCats = await Category.find({ type: 'service' }).lean();
    if (serviceCats.length === 0) return res.json([]);

    // Build counts via aggregation on Service collection
    const Service = require('../models/Service');
    const counts = await Service.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]);
    const countMap = counts.reduce((acc, c) => { acc[c._id] = c.count; return acc; }, {});

    const result = serviceCats
      .map(c => ({
        _id: c._id,
        name: c.name,
        subtitle: c.subtitle,
        imageUrl: c.imageUrl.startsWith('/') ? c.imageUrl : '/' + c.imageUrl,
        count: countMap[c.name] || 0
      }))
      .sort((a,b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));

    res.json(result);
  } catch (err) {
    console.error('Error building service categories with counts', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Public: product categories with product counts (wedding side)
// Returns: [{ _id, name, subtitle, imageUrl, count }]
router.get('/public/product-categories-with-count', async (req, res) => {
  try {
    const productCats = await Category.find({ type: 'product' }).lean();
    if (productCats.length === 0) return res.json([]);

    const Product = require('../models/Product');
    const counts = await Product.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]);
    const countMap = counts.reduce((acc, c) => { acc[c._id] = c.count; return acc; }, {});

    const result = productCats.map(c => ({
      _id: c._id,
      name: c.name,
      subtitle: c.subtitle,
      imageUrl: c.imageUrl.startsWith('/') ? c.imageUrl : '/' + c.imageUrl,
      count: countMap[c.name] || 0
    })).sort((a,b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));

    res.json(result);
  } catch (err) {
    console.error('Error building product categories with counts', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Public: rental categories with rental counts
router.get('/public/rental-categories-with-count', async (req, res) => {
  try {
    const rentalCats = await Category.find({ type: 'rental' }).lean();
    if (rentalCats.length === 0) return res.json([]);

    const Rental = require('../models/Rental');
    const counts = await Rental.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]);
    const countMap = counts.reduce((acc, c) => { acc[c._id] = c.count; return acc; }, {});

    const result = rentalCats.map(c => ({
      _id: c._id,
      name: c.name,
      subtitle: c.subtitle,
      imageUrl: c.imageUrl.startsWith('/') ? c.imageUrl : '/' + c.imageUrl,
      count: countMap[c.name] || 0
    })).sort((a,b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));

    res.json(result);
  } catch (err) {
    console.error('Error building rental categories with counts', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Public: customization categories with customize counts
// Returns: [{ _id, name, subtitle, imageUrl, count }]
router.get('/public/customization-categories-with-count', async (req, res) => {
  try {
    const customizeCats = await Category.find({ type: 'customize' }).lean();
    if (customizeCats.length === 0) return res.json([]);

    const Customize = require('../models/Customize');
    const counts = await Customize.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]);
    const countMap = counts.reduce((acc, c) => { acc[c._id] = c.count; return acc; }, {});

    const result = customizeCats.map(c => ({
      _id: c._id,
      name: c.name,
      subtitle: c.subtitle,
      imageUrl: c.imageUrl.startsWith('/') ? c.imageUrl : '/' + c.imageUrl,
      count: countMap[c.name] || 0
    })).sort((a,b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));

    res.json(result);
  } catch (err) {
    console.error('Error building customization categories with counts', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});



// Home.jsx mai categories display horahi
// Home.jsx mai categories display horahi
router.get('/categories/random-mixed', async (req, res) => {
  try {
    console.log('[categoryRoutes] GET /categories/random-mixed called');
    const [products, services] = await Promise.all([
      Category.find({ type: 'product' }).lean(),
      Category.find({ type: 'service' }).lean()
    ]);
    console.log(`[categoryRoutes] found ${products.length} product-cats and ${services.length} service-cats`);
    let all = [...products, ...services].map(c => ({
      _id: c._id,
      name: c.name,
      imageUrl: c.imageUrl || c.image // fallback if needed
    }));
    // Shuffle
    all = all.sort(() => Math.random() - 0.5);
  // Pick random count between 2 and 10 (max available)
  const count = Math.max(2, Math.min(10, all.length));
  console.log(`[categoryRoutes] returning ${Math.min(count, all.length)} categories`);
  res.json(all.slice(0, count));
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// List categories by type (keep after specific routes so 'random-mixed' doesn't match :type)
router.get('/categories/:type', async (req, res) => {
  try {
    let type = req.params.type.toLowerCase();
    console.log(`[categoryRoutes] GET /categories/${type} called`);
    if (!['product', 'service', 'rental', 'customize'].includes(type)) return res.status(400).json({ message: 'Invalid type' });
    const list = await Category.find({ type }).sort({ createdAt: -1 });
    console.log(`[categoryRoutes] Found ${list.length} categories for type=${type}`);
    res.json(list);
  } catch (err) {
    console.error('[categoryRoutes] Error in GET /categories/:type', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
