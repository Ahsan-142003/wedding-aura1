const express = require('express');
const router = express.Router();

const Rating = require('../models/Rating');
const ProductOrder = require('../models/ProductOrders');
const CustomizeOrder = require('../models/CustomizeOrder');
const Customize = require('../models/Customize');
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
      // For customize orders, only allow rating from OrderHistory with delivered status
      if (orderId) {
        // Check specific order by orderId
        const order = await CustomizeOrder.findOne({ _id: orderId, userId, status: 'Delivered' }).lean();
        if (!order) return res.status(403).json({ message: 'Customization order has not been marked delivered for this user' });
      } else {
        // No orderId means rating from product page - not allowed for customizations
        return res.status(403).json({ message: 'Customization ratings can only be given from order history after delivery' });
      }
    }
    // For rental and service types, we don't need delivery verification
    // as they are based on booking status completion

    // For customization ratings, ensure itemId points to the original Customize item, not the CustomizeOrder
    let finalItemId = itemId;
    let finalVendorId = vendorId;
    
    if (itemType === 'customize' && orderId) {
      try {
        const customizeOrder = await CustomizeOrder.findById(orderId).select('vendorId customizeId');
        console.log('CustomizeOrder found for rating:', customizeOrder);
        
        // Get vendorId from order or original customize item
        if (customizeOrder && customizeOrder.vendorId) {
          finalVendorId = customizeOrder.vendorId;
          console.log('Using vendorId from CustomizeOrder:', finalVendorId);
        }
        
        // For itemId, use customizeId if available, otherwise keep the provided itemId
        if (customizeOrder && customizeOrder.customizeId) {
          finalItemId = customizeOrder.customizeId;
          console.log('Using customizeId as itemId:', finalItemId);
          
          // If still no vendorId, get it from the original customize item
          if (!finalVendorId) {
            const originalCustomize = await Customize.findById(customizeOrder.customizeId).select('vendorId');
            if (originalCustomize && originalCustomize.vendorId) {
              finalVendorId = originalCustomize.vendorId;
              console.log('Using vendorId from original Customize item:', finalVendorId);
            }
          }
        } else {
          console.log('No customizeId found, using provided itemId:', finalItemId);
        }
      } catch (error) {
        console.warn('Failed to fetch details from CustomizeOrder:', error);
      }
    }

    // Check for existing rating - use orderId for products/customizations to allow multiple ratings per item
    // For products and customizations with orderId, check by orderId+itemId+userId
    // For rentals/services without orderId, check by itemId+userId (old behavior)
    let existing;
    if (orderId && (itemType === 'product' || itemType === 'customize')) {
      existing = await Rating.findOne({ orderId, itemId: finalItemId, userId });
    } else {
      existing = await Rating.findOne({ itemId: finalItemId, itemType, userId });
    }
    
    if (existing) {
      existing.stars = stars;
      existing.review = review || existing.review;
      existing.images = Array.isArray(images) ? images : existing.images;
      existing.vendorId = finalVendorId || existing.vendorId;
      await existing.save();
      return res.json({ message: 'Rating updated', rating: existing });
    }

    // Create new rating with orderId if provided
    const rating = new Rating({ itemId: finalItemId, itemType, vendorId: finalVendorId, userId, stars, review, images, orderId });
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
    
    let query = { itemType: type, itemId: id };
    
    // For customizations, also include ratings that might be stored with CustomizeOrder IDs
    if (type === 'customize') {
      // Find all CustomizeOrders that reference this customize item
      const relatedOrders = await CustomizeOrder.find({ customizeId: id }).select('_id');
      const orderIds = relatedOrders.map(order => order._id);
      
      // Include ratings for both the original customize item and related orders
      if (orderIds.length > 0) {
        query = {
          itemType: type,
          $or: [
            { itemId: id }, // Original customize item ID
            { itemId: { $in: orderIds } } // Related CustomizeOrder IDs
          ]
        };
      }
      console.log('Customize ratings query:', JSON.stringify(query));
    }
    
    const ratings = await Rating.find(query)
      .populate('userId', 'fullName email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .lean();
    const total = await Rating.countDocuments(query);
    console.log(`Found ${total} ratings for ${type} ${id}`);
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
    
    let matchCondition = { itemType: type, itemId: new mongoose.Types.ObjectId(id) };
    
    // For customizations, also include ratings that might be stored with CustomizeOrder IDs
    if (type === 'customize') {
      const relatedOrders = await CustomizeOrder.find({ customizeId: id }).select('_id');
      const orderIds = relatedOrders.map(order => new mongoose.Types.ObjectId(order._id));
      
      if (orderIds.length > 0) {
        matchCondition = {
          itemType: type,
          $or: [
            { itemId: new mongoose.Types.ObjectId(id) }, // Original customize item ID
            { itemId: { $in: orderIds } } // Related CustomizeOrder IDs
          ]
        };
      }
      console.log('Customize summary query:', JSON.stringify(matchCondition));
    }
    
    const agg = await Rating.aggregate([
      { $match: matchCondition },
      { $group: { _id: null, avgStars: { $avg: '$stars' }, count: { $sum: 1 } } }
    ]);
    
    if (!agg || agg.length === 0) return res.json({ avgStars: 0, count: 0 });
    console.log(`Summary for ${type} ${id}:`, agg[0]);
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
