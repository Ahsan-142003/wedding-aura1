const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const jwt = require('jsonwebtoken');
const Customize = require('../models/Customize');
const CustomizeCart = require('../models/CustomizeCart');
const CustomizeOrder = require('../models/CustomizeOrder');

const router = express.Router();

// Auth middleware
const SECRET_KEY = process.env.JWT_SECRET || 'weddingAura';
function verifyToken(req, res, next) {
  try {
    const authHeader = req.headers['authorization'] || req.headers['Authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authorization token missing' });
    }
    const token = authHeader.split(' ')[1];
    const payload = jwt.verify(token, SECRET_KEY);
    req.userId = payload.id;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

const sanitizeCustomize = (doc) => {
  if (!doc) return doc;
  const plain = doc.toObject ? doc.toObject() : { ...doc };
  const sanitized = { ...plain };
  delete sanitized.targetGender;
  return sanitized;
};

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/customize/');
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|webp/;
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowedTypes.test(ext)) cb(null, true);
  else cb(new Error('Only image files are allowed!'), false);
};

if (!fs.existsSync('uploads/customize')) {
  fs.mkdirSync('uploads/customize', { recursive: true });
}

// Storage for user uploaded customization images
const userCustomizeStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/userCustomize/');
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

// File filter for user customization uploads
const userCustomizeFileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|webp|gif/;
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowedTypes.test(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed!'), false);
  }
};

if (!fs.existsSync('uploads/userCustomize')) {
  fs.mkdirSync('uploads/userCustomize', { recursive: true });
}

const upload = multer({ storage, fileFilter });
const userCustomizeUpload = multer({ 
  storage: userCustomizeStorage, 
  fileFilter: userCustomizeFileFilter,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Create customization
router.post('/add', upload.fields([
  { name: 'image', maxCount: 1 },
  { name: 'gallery', maxCount: 10 }
]), async (req, res) => {
  try {
    const coverFile = req.files['image'] ? req.files['image'][0].filename : null;
    const galleryFiles = req.files['gallery'] ? req.files['gallery'].map(f => f.filename) : [];

    const imageUrl = coverFile ? `/uploads/customize/${coverFile}` : '';
    const galleryUrls = galleryFiles.map(f => `/uploads/customize/${f}`);

    if (!imageUrl) {
      return res.status(400).json({ error: 'Cover image required' });
    }

    // Parse JSON fields if provided
    let customizationOptions = [];
    let availableColors = [];
    let availableSizes = [];
    let customSizeText = '';
    try {
      if (req.body.customizationOptions) customizationOptions = JSON.parse(req.body.customizationOptions);
    } catch (e) { /* ignore parse error */ }
    try {
      if (req.body.availableColors) availableColors = JSON.parse(req.body.availableColors);
    } catch (e) { /* ignore parse error */ }
    try {
      if (req.body.availableSizes) availableSizes = JSON.parse(req.body.availableSizes);
    } catch (e) { /* ignore parse error */ }

    // Normalize availableSizes: ensure array of trimmed non-empty strings
    if (!Array.isArray(availableSizes)) {
      // if it's a comma-separated string, split it
      if (typeof availableSizes === 'string' && availableSizes.includes(',')) {
        availableSizes = availableSizes.split(',');
      } else {
        availableSizes = [];
      }
    }
    availableSizes = availableSizes.map(s => (s || '').toString().trim()).filter(Boolean);

    if (req.body.customSize !== undefined) {
      const customEntries = req.body.customSize
        .toString()
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);
      customSizeText = customEntries.join(', ');
      if (customEntries.length > 0) {
        const merged = new Set([...availableSizes, ...customEntries]);
        availableSizes = Array.from(merged);
      }
    }

    const genderValue = (req.body.gender || req.body.targetGender || 'Both').toString();

    const newCustomize = new Customize({
      vendorId: req.body.vendorId,
      name: req.body.name,
      category: req.body.category,
      // support both price and basePrice
      price: req.body.price ? Number(req.body.price) : undefined,
      basePrice: req.body.basePrice ? Number(req.body.basePrice) : undefined,
      description: req.body.description,
      measurements: req.body.measurements,
      gender: genderValue,
      location: req.body.location,
      image: imageUrl,
      imageName: req.files['image'] ? req.files['image'][0].originalname : undefined,
      gallery: galleryUrls,
      stock: req.body.stock ? Number(req.body.stock) : 0,
      deliveryFee: req.body.deliveryFee ? Number(req.body.deliveryFee) : undefined,
      customizationOptions,
      availableColors,
      availableSizes,
      customSize: customSizeText,
      productionTime: req.body.productionTime ? Number(req.body.productionTime) : undefined,
      minOrderQuantity: req.body.minOrderQuantity ? Number(req.body.minOrderQuantity) : undefined,
      customizationInstructions: req.body.customizationInstructions
    });

  await newCustomize.save();
  res.status(201).json(sanitizeCustomize(newCustomize));
  } catch (error) {
    console.error('Error saving customization:', error);
    res.status(500).json({ error: 'Failed to save customization', details: error.message });
  }
});

// Root POST (fallback) -> behaves same as /add
router.post('/', upload.fields([
  { name: 'image', maxCount: 1 },
  { name: 'gallery', maxCount: 10 }
]), async (req, res) => {
  try {
    const coverFile = req.files['image'] ? req.files['image'][0].filename : null;
    const galleryFiles = req.files['gallery'] ? req.files['gallery'].map(f => f.filename) : [];

    const imageUrl = coverFile ? `/uploads/customize/${coverFile}` : '';
    const galleryUrls = galleryFiles.map(f => `/uploads/customize/${f}`);

    if (!imageUrl) {
      return res.status(400).json({ error: 'Cover image required' });
    }

    let customizationOptions = [];
    let availableColors = [];
    let availableSizes = [];
    let customSizeText = '';
    try { if (req.body.customizationOptions) customizationOptions = JSON.parse(req.body.customizationOptions); } catch (e) {}
    try { if (req.body.availableColors) availableColors = JSON.parse(req.body.availableColors); } catch (e) {}
    try { if (req.body.availableSizes) availableSizes = JSON.parse(req.body.availableSizes); } catch (e) {}

    if (!Array.isArray(availableSizes)) {
      if (typeof availableSizes === 'string' && availableSizes.includes(',')) availableSizes = availableSizes.split(',');
      else availableSizes = [];
    }
    availableSizes = availableSizes.map(s => (s || '').toString().trim()).filter(Boolean);

    if (req.body.customSize !== undefined) {
      const customEntries = req.body.customSize
        .toString()
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);
      customSizeText = customEntries.join(', ');
      if (customEntries.length > 0) {
        const merged = new Set([...availableSizes, ...customEntries]);
        availableSizes = Array.from(merged);
      }
    }

    const genderValue = (req.body.gender || req.body.targetGender || 'Both').toString();

    const newCustomize = new Customize({
      vendorId: req.body.vendorId,
      name: req.body.name,
      category: req.body.category,
      price: req.body.price ? Number(req.body.price) : undefined,
      basePrice: req.body.basePrice ? Number(req.body.basePrice) : undefined,
      description: req.body.description,
      measurements: req.body.measurements,
      gender: genderValue,
      location: req.body.location,
      image: imageUrl,
      imageName: req.files['image'] ? req.files['image'][0].originalname : undefined,
      gallery: galleryUrls,
      stock: req.body.stock ? Number(req.body.stock) : 0,
      deliveryFee: req.body.deliveryFee ? Number(req.body.deliveryFee) : undefined,
      customizationOptions,
      availableColors,
      availableSizes,
  customSize: customSizeText,
      productionTime: req.body.productionTime ? Number(req.body.productionTime) : undefined,
      minOrderQuantity: req.body.minOrderQuantity ? Number(req.body.minOrderQuantity) : undefined,
      customizationInstructions: req.body.customizationInstructions
    });

  await newCustomize.save();
  res.status(201).json(sanitizeCustomize(newCustomize));
  } catch (error) {
    console.error('Error saving customization:', error);
    res.status(500).json({ error: 'Failed to save customization', details: error.message });
  }
});

// List customizations (optional filter by vendorId)
router.get('/', async (req, res) => {
  try {
    const filter = req.query.vendorId ? { vendorId: req.query.vendorId } : {};
  const list = await Customize.find(filter);
  res.json(list.map(sanitizeCustomize));
  } catch (err) {
    console.error('Error fetching customizations:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ==================== CUSTOMIZE CART ROUTES (MUST BE BEFORE /:id) ====================

// GET /api/customize/cart -> Get all active customize cart items for user
router.get('/cart', verifyToken, async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId) return res.status(401).json({ error: 'Login required' });
    let items = await CustomizeCart.find({ userId, status: 'Active' }).sort({ createdAt: -1 });
    // Attach current stock for each item
    items = await Promise.all(items.map(async (item) => {
      const customize = await require('../models/Customize').findById(item.customizeId);
      return {
        ...item.toObject(),
        stock: customize ? customize.stock : 0
      };
    }));
    res.json(items);
  } catch (err) {
    console.error('CustomizeCart GET error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/customize/cart/add -> Add customization item to cart
router.post('/cart/add', verifyToken, userCustomizeUpload.any(), async (req, res) => {
  try {
    const { 
      customizeId, 
      quantity = 1,
      selectedColor,
      selectedSize,
      customizationDetails,
      fileFields
    } = req.body;
    
    const userId = req.userId;
    if (!userId) return res.status(401).json({ error: 'Login required' });
    if (!customizeId) return res.status(400).json({ error: 'customizeId required' });

    const customize = await Customize.findById(customizeId);
    if (!customize) return res.status(404).json({ error: 'Customization product not found' });

    // Parse customization details and file fields list
    let customizationDetailsObj = {};
    let fileFieldsList = [];
    
    try {
      if (customizationDetails) {
        customizationDetailsObj = JSON.parse(customizationDetails);
      }
    } catch (e) {
      customizationDetailsObj = {};
    }

    try {
      if (fileFields) {
        fileFieldsList = JSON.parse(fileFields);
      }
    } catch (e) {
      fileFieldsList = [];
    }

    // Process uploaded files and add their paths to customizationDetailsObj
    if (req.files && req.files.length > 0) {
      req.files.forEach(file => {
        const fieldName = file.fieldname;
        const filePath = `/uploads/userCustomize/${file.filename}`;
        customizationDetailsObj[fieldName] = filePath;
      });
    }

    const finalCustomizationDetails = JSON.stringify(customizationDetailsObj);

    // Check if EXACT same item exists in cart (same color, size, and customization details)
    let cartItem = await CustomizeCart.findOne({ 
      userId, 
      customizeId, 
      status: 'Active',
      selectedColor: selectedColor || '',
      selectedSize: selectedSize || '',
      customizationDetails: finalCustomizationDetails
    });
    
    if (cartItem) {
      // Only update quantity if EXACT same customization exists
      cartItem.quantity += Number(quantity) || 1;
      await cartItem.save();
      return res.json({ message: 'Customize cart updated', item: cartItem });
    }

    // Create new cart item (even if same product but different customization)
    const price = Number(customize.price || customize.basePrice || 0);
    cartItem = new CustomizeCart({
      userId,
      customizeId,
      name: customize.name,
      image: customize.image,
      category: customize.category,
      price: price,
      basePrice: customize.basePrice,
      deliveryFee: customize.deliveryFee || 0,
      description: customize.description,
      location: customize.location,
      selectedColor: selectedColor || '',
      selectedSize: selectedSize || '',
      customizationDetails: finalCustomizationDetails,
      productionTime: customize.productionTime || 7,
      quantity: Number(quantity) || 1,
      isOnSale: customize.isOnSale || false,
      salePercentage: customize.salePercentage || 0
    });

    await cartItem.save();
    res.status(201).json({ message: 'Added to customize cart', item: cartItem });
  } catch (err) {
    console.error('CustomizeCart ADD error:', err);
    res.status(500).json({ error: 'Server error', details: err.message });
  }
});

// PATCH /api/customize/cart/item/:id -> Update cart item quantity or details
router.patch('/cart/item/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { 
      quantity, 
      status,
      selectedColor,
      selectedSize,
      customMeasurements,
      customizationDetails
    } = req.body;
    
    const cartItem = await CustomizeCart.findById(id);
    if (!cartItem) return res.status(404).json({ error: 'Cart item not found' });

    if (quantity !== undefined) cartItem.quantity = Math.max(1, Number(quantity) || 1);
    if (status) cartItem.status = status;
    if (selectedColor !== undefined) cartItem.selectedColor = selectedColor;
    if (selectedSize !== undefined) cartItem.selectedSize = selectedSize;
    if (customMeasurements !== undefined) cartItem.customMeasurements = customMeasurements;
    if (customizationDetails !== undefined) cartItem.customizationDetails = customizationDetails;

    await cartItem.save();
    res.json({ message: 'Customize cart item updated', item: cartItem });
  } catch (err) {
    console.error('CustomizeCart UPDATE error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/customize/cart/item/:id -> Remove item from cart (permanently delete from database)
router.delete('/cart/item/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    const cartItem = await CustomizeCart.findByIdAndDelete(id);
    if (!cartItem) return res.status(404).json({ error: 'Cart item not found' });
    
    res.json({ message: 'Customize cart item removed' });
  } catch (err) {
    console.error('CustomizeCart DELETE error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/customize/cart/clear -> Clear all active customize cart items (permanently delete from database)
router.delete('/cart/clear', verifyToken, async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId) return res.status(401).json({ error: 'Login required' });
    
    await CustomizeCart.deleteMany({ userId, status: 'Active' });
    res.json({ message: 'Customize cart cleared' });
  } catch (err) {
    console.error('CustomizeCart CLEAR error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});


// POST /api/customize/create-order-from-cart -> create CustomizeOrder(s) from active customize cart items
router.post('/create-order-from-cart', verifyToken, async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId) return res.status(401).json({ error: 'Login required' });

    const cartItems = await CustomizeCart.find({ userId, status: 'Active' });
    if (!cartItems || cartItems.length === 0) {
      return res.status(400).json({ error: 'No active customize cart items to create order from' });
    }

    const createdOrders = [];

    for (const ci of cartItems) {
      let customize = null;
      try {
        customize = await Customize.findById(ci.customizeId);
      } catch (e) {}
      const vendorId = (customize && customize.vendorId) ? customize.vendorId : null;
      if (!vendorId) continue; // skip if no vendor

      const isOnSale = ci.isOnSale || false;
      const salePercentage = ci.salePercentage || 0;
      const finalPrice = (isOnSale && salePercentage > 0)
        ? Math.round(ci.price - (ci.price * salePercentage / 100))
        : ci.price;
      const details = {
        title: ci.name,
        description: ci.customizationDetails || ci.description || '',
        quantity: ci.quantity || 1,
        price: finalPrice,
        isOnSale,
        salePercentage,
        options: {
          selectedColor: ci.selectedColor,
          selectedSize: ci.selectedSize,
          customMeasurements: ci.customMeasurements,
          productionTime: ci.productionTime,
          deliveryFee: ci.deliveryFee,
          customizationDetails: ci.customizationDetails
        }
          ,
          image: ci.image || '' // Pass image from cart item to order details
        };

      const order = new CustomizeOrder({
        userId,
        vendorId,
        customizeId: ci.customizeId, // Store reference to original customize item
        details,
        status: 'Pending'
      });

      await order.save();
      createdOrders.push(order);
    }

    if (createdOrders.length === 0) {
      return res.status(400).json({ error: 'No valid customize items found to create orders.' });
    }

    // Remove created cart items
    await CustomizeCart.deleteMany({ userId, status: 'Active' });

    res.json({ message: 'Customize orders created from cart', orders: createdOrders });
  } catch (err) {
    console.error('Error creating orders from customize cart:', err);
    res.status(500).json({ error: 'Server error creating orders from customize cart' });
  }
});

// ==================== END CART ROUTES ====================

// Get by id
router.get('/:id', async (req, res) => {
  try {
  const item = await Customize.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Customization not found' });
  res.json(sanitizeCustomize(item));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update customization
router.put('/:id', upload.fields([
  { name: 'image', maxCount: 1 },
  { name: 'gallery', maxCount: 10 }
]), async (req, res) => {
  try {
    const id = req.params.id;
    const item = await Customize.findById(id);
    if (!item) return res.status(404).json({ message: 'Customization not found' });

  // Basic fields
    item.name = req.body.name || item.name;
    item.category = req.body.category || item.category;
    if (req.body.basePrice !== undefined) item.basePrice = req.body.basePrice;
    if (req.body.price !== undefined) item.price = req.body.price;
    // Update gender if provided (support legacy field name)
    if (req.body.gender !== undefined || req.body.targetGender !== undefined) {
      const g = (req.body.gender || req.body.targetGender || '').toString();
      if (g) {
        item.gender = g;
      }
    }
    item.description = req.body.description || item.description;
    item.measurements = req.body.measurements || item.measurements;
    item.location = req.body.location || item.location;
    if (req.body.stock !== undefined) item.stock = req.body.stock;
    if (req.body.deliveryFee !== undefined && req.body.deliveryFee !== '') item.deliveryFee = req.body.deliveryFee;

    // parse arrays
    try { if (req.body.customizationOptions) item.customizationOptions = JSON.parse(req.body.customizationOptions); } catch (e) {}
    try { if (req.body.availableColors) item.availableColors = JSON.parse(req.body.availableColors); } catch (e) {}
    try {
      if (req.body.availableSizes) {
        let parsedSizes = JSON.parse(req.body.availableSizes);
        if (!Array.isArray(parsedSizes) && typeof parsedSizes === 'string' && parsedSizes.includes(',')) {
          parsedSizes = parsedSizes.split(',');
        }
        if (Array.isArray(parsedSizes)) {
          item.availableSizes = parsedSizes.map(s => (s || '').toString().trim()).filter(Boolean);
        }
      }
    } catch (e) {}

    if (req.body.customSize !== undefined) {
      const customEntries = req.body.customSize
        .toString()
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);
      item.customSize = customEntries.join(', ');
      if (customEntries.length > 0) {
        const merged = new Set([...(item.availableSizes || []), ...customEntries]);
        item.availableSizes = Array.from(merged);
      } else if (req.body.customSize === '') {
        item.customSize = '';
        if (Array.isArray(item.availableSizes)) {
          item.availableSizes = item.availableSizes.filter(Boolean);
        }
      }
    }

    if (req.body.productionTime !== undefined) item.productionTime = req.body.productionTime;
    if (req.body.minOrderQuantity !== undefined) item.minOrderQuantity = req.body.minOrderQuantity;
    item.customizationInstructions = req.body.customizationInstructions || item.customizationInstructions;

    // Update images
    if (req.files['image']) {
      item.image = '/uploads/customize/' + req.files['image'][0].filename;
      item.imageName = req.files['image'][0].originalname;
    } else if (req.body.removeImage === 'true') {
      item.image = '';
      item.imageName = '';
    }

    if (req.files['gallery'] && req.files['gallery'].length > 0) {
      item.gallery = req.files['gallery'].map(f => '/uploads/customize/' + f.filename);
    } else if (req.body.retainGallery) {
      try {
        const retain = JSON.parse(req.body.retainGallery);
        if (Array.isArray(retain)) item.gallery = retain;
      } catch (e) {
        console.warn('Failed to parse retainGallery', e.message);
      }
    }

  await item.save();
  await Customize.updateOne({ _id: item._id }, { $unset: { targetGender: '' } });
  res.json({ message: 'Customization updated successfully', item: sanitizeCustomize(item) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Delete customization
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Customize.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Customization not found' });
    res.json({ message: 'Customization deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Apply sale to customization
router.put('/sale/:id', async (req, res) => {
  try {
    const { salePercentage, isOnSale } = req.body;
    if (salePercentage < 0 || salePercentage > 100) {
      return res.status(400).json({ message: 'Sale percentage must be between 0 and 100' });
    }

    const item = await Customize.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Customization not found' });

    item.salePercentage = Number(salePercentage);
    item.isOnSale = isOnSale !== undefined ? isOnSale : salePercentage > 0;

    await item.save();
    res.json({ message: 'Sale applied successfully', item: sanitizeCustomize(item) });
  } catch (error) {
    console.error('Error applying sale to customization:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Remove sale from customization
router.put('/remove-sale/:id', async (req, res) => {
  try {
    const item = await Customize.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Customization not found' });

    item.salePercentage = 0;
    item.isOnSale = false;

    await item.save();
    res.json({ message: 'Sale removed successfully', item: sanitizeCustomize(item) });
  } catch (error) {
    console.error('Error removing sale from customization:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
