const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const CustomizeOrder = require('../models/CustomizeOrder');
const User = require('../models/User');
const Vendor = require('../models/Vendor');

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

// Place a customization order (customer)
router.post('/place', verifyToken, async (req, res) => {
  try {
    const { vendorId, details } = req.body;
    if (!vendorId || !details || !details.price || !details.customizeId) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    // Ensure customizeId is present in details
    const order = new CustomizeOrder({
      userId: req.userId,
      vendorId,
      details: { ...details, customizeId: details.customizeId },
      status: 'Pending'
    });
    await order.save();
    res.status(201).json(order);
  } catch (err) {
    res.status(500).json({ error: 'Failed to place order', details: err.message });
  }
});

// Get all orders for a vendor
router.get('/vendor/:vendorId', verifyToken, async (req, res) => {
  try {
    const orders = await CustomizeOrder.find({ vendorId: req.params.vendorId })
      .populate('userId', 'fullName email')
      .sort({ createdAt: -1 });
    res.json({ orders });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch orders', details: err.message });
  }
});

// Accept/Reject an order (vendor)
router.post('/:orderId/:action', verifyToken, async (req, res) => {
  try {
    const { orderId, action } = req.params;
    if (!['accept', 'reject'].includes(action)) {
      return res.status(400).json({ error: 'Invalid action' });
    }
    const order = await CustomizeOrder.findById(orderId);
    if (!order) return res.status(404).json({ error: 'Order not found' });

    // --- STOCK DECREMENT ON ACCEPTANCE ---
    if (action === 'accept') {
      const Customize = require('../models/Customize');
      let customizeProduct = null;
      if (order.details.customizeId) {
        customizeProduct = await Customize.findById(order.details.customizeId);
      } else if (order.details.title) {
        customizeProduct = await Customize.findOne({ name: order.details.title });
      }
      if (customizeProduct) {
        customizeProduct.stock -= order.details.quantity;
        if (customizeProduct.stock < 0) customizeProduct.stock = 0;
        await customizeProduct.save();
      }
    }

    order.status = action === 'accept' ? 'Accepted' : 'Rejected';
    order.updatedAt = Date.now();
    await order.save();
    res.json({ message: `Order ${action}ed`, order });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update order', details: err.message });
  }
});

// Get all orders for a customer
router.get('/customer/:userId', verifyToken, async (req, res) => {
  try {
    const orders = await CustomizeOrder.find({ userId: req.params.userId })
      .populate('vendorId', 'fullName email')
      .sort({ createdAt: -1 });
    res.json({ orders });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch orders', details: err.message });
  }
});

module.exports = router;
