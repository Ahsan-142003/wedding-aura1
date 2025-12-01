const express = require('express');
const router = express.Router();

const Rating = require('../models/Rating');
const ProductOrder = require('../models/ProductOrders');
const CustomizeOrder = require('../models/CustomizeOrder');
const path = require('path');
const upload = require('../middleware/uploadRatingImage');
// Upload rating image(s)
router.post('/upload', upload.array('images', 5), (req, res) => {
  // Returns array of URLs for uploaded images
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ message: 'No files uploaded' });
  }
  // Build URLs for each file
  const urls = req.files.map(file => {
    // e.g. /uploads/rating/filename.jpg
    return '/uploads/rating/' + file.filename;
  });
  res.json({ urls });
});

// Create or update a rating by a user for an item
router.post('/', async (req, res) => {
  try {
    const { itemId, itemType, vendorId, userId, stars, review, images, orderId } = req.body;
    if (!itemId || !itemType || !userId || !stars) {
      return res.status(400).json({ message: 'itemId, itemType, userId and stars are required' });
    }

    // Verify delivery eligibility for products and customize orders
    // Only allow rating if the user actually received (vendorStatus === 'Delivered' for products, isDelivered for customize)
    if (itemType === 'product') {
      // If orderId is provided, check that specific order; otherwise check any order
      if (orderId) {
        const hasDelivered = await ProductOrder.findOne({
          _id: orderId,
          userId,
          items: { $elemMatch: { productId: itemId, vendorStatus: 'Delivered' } }
        }).lean();
        if (!hasDelivered) return res.status(403).json({ message: 'Product has not been marked delivered for this order' });
      } else {
        // Fallback: check if product is delivered in any order
        const hasDelivered = await ProductOrder.findOne({
          userId,
          items: { $elemMatch: { productId: itemId, vendorStatus: 'Delivered' } }
        }).lean();
        if (!hasDelivered) return res.status(403).json({ message: 'Product has not been marked delivered for this user' });
      }
    } else if (itemType === 'customize') {
      // For customize orders the order id should match and isDelivered must be true
      const order = await CustomizeOrder.findOne({ _id: itemId, userId, isDelivered: true }).lean();
      if (!order) return res.status(403).json({ message: 'Customization order has not been marked delivered for this user' });
    }
    // For rental and service types, we don't need delivery verification
    // as they are based on booking status completion

    // Check for existing rating - use orderId for products/customizations to allow multiple ratings per item
    // For products and customizations with orderId, check by orderId+itemId+userId
    // For rentals/services without orderId, check by itemId+userId (old behavior)
    let existing;
    if (orderId && (itemType === 'product' || itemType === 'customize')) {
      existing = await Rating.findOne({ orderId, itemId, userId });
    } else {
      existing = await Rating.findOne({ itemId, itemType, userId });
    }
    
    if (existing) {
      existing.stars = stars;
      existing.review = review || existing.review;
      existing.images = Array.isArray(images) ? images : existing.images;
      existing.vendorId = vendorId || existing.vendorId;
      await existing.save();
      return res.json({ message: 'Rating updated', rating: existing });
    }

    // Create new rating with orderId if provided
    const rating = new Rating({ itemId, itemType, vendorId, userId, stars, review, images, orderId });
    await rating.save();
    res.status(201).json({ message: 'Rating created', rating });
  } catch (err) {
    console.error('Rating create error', err);
    res.status(500).json({ message: 'Server error creating rating' });
  }
});

// Get ratings for a product/customize/rental/service
router.get('/product/:type/:id', async (req, res) => {
  try {
    const { type, id } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const query = { itemType: type, itemId: id };
    const ratings = await Rating.find(query)
      .populate('userId', 'fullName email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .lean();
    const total = await Rating.countDocuments(query);
    res.json({ total, page: Number(page), limit: Number(limit), ratings });
  } catch (err) {
    console.error('Fetch ratings error', err);
    res.status(500).json({ message: 'Server error fetching ratings' });
  }
});

// Summary (avg stars & counts) for an item
router.get('/product/:type/:id/summary', async (req, res) => {
  try {
    const { type, id } = req.params;
    const mongoose = require('mongoose');
    const agg = await Rating.aggregate([
      { $match: { itemType: type, itemId: new mongoose.Types.ObjectId(id) } },
      { $group: { _id: '$itemId', avgStars: { $avg: '$stars' }, count: { $sum: 1 } } }
    ]);
    if (!agg || agg.length === 0) return res.json({ avgStars: 0, count: 0 });
    res.json({ avgStars: Number(agg[0].avgStars.toFixed(2)), count: agg[0].count });
  } catch (err) {
    console.error('Rating summary error', err);
    res.status(500).json({ message: 'Server error computing summary' });
  }
});

// Get ratings by user
router.get('/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const ratings = await Rating.find({ userId }).sort({ createdAt: -1 }).lean();
    res.json({ ratings });
  } catch (err) {
    console.error('Fetch user ratings error', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Vendor reply to a rating
router.put('/:id/reply', async (req, res) => {
  try {
    const { id } = req.params;
    const { replyText } = req.body;
    if (!replyText) return res.status(400).json({ message: 'replyText required' });
    const rating = await Rating.findById(id);
    if (!rating) return res.status(404).json({ message: 'Rating not found' });
    rating.vendorReply = { text: replyText, repliedAt: new Date() };
    await rating.save();
    res.json({ message: 'Reply saved', rating });
  } catch (err) {
    console.error('Save reply error', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete rating
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await Rating.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ message: 'Rating not found' });
    res.json({ message: 'Rating deleted' });
  } catch (err) {
    console.error('Delete rating error', err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
