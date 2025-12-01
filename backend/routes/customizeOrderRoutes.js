const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const CustomizeOrder = require('../models/CustomizeOrder');
const User = require('../models/User');
const Vendor = require('../models/Vendor');

// Mark a customization order as delivered (vendor action)
router.put('/:orderId/delivered', async (req, res) => {
  try {
    const { orderId } = req.params;
    const order = await CustomizeOrder.findById(orderId);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    // Only update isDelivered, do not change status
    if (order.status !== 'Accepted') return res.status(400).json({ error: 'Can only deliver accepted orders' });
    if (order.isDelivered) return res.status(400).json({ error: 'Already marked as delivered' });
    order.isDelivered = true;
    await order.save();
    res.json({ message: 'Order marked as delivered', order });
  } catch (err) {
    res.status(500).json({ error: 'Server error marking order delivered' });
  }
});

// Mark a customization order as undelivered (vendor action)
router.put('/:orderId/undelivered', async (req, res) => {
  try {
    const { orderId } = req.params;
    const order = await CustomizeOrder.findById(orderId);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    // Only update isDelivered, do not change status
    if (order.status !== 'Accepted') return res.status(400).json({ error: 'Can only update accepted orders' });
    if (!order.isDelivered) return res.status(400).json({ error: 'Order is not marked as delivered' });
    order.isDelivered = false;
    await order.save();
    res.json({ message: 'Order marked as undelivered', order });
  } catch (err) {
    res.status(500).json({ error: 'Server error marking order undelivered' });
  }
});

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

// Get all orders for a vendor (no auth)
router.get('/vendor/:vendorId', async (req, res) => {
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
      const { sendEmail } = require('../utils/emailService');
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
      // Send email to customer
      const user = await require('../models/User').findById(order.userId);
      if (user && user.email) {
        let descriptionHtml = `<h2>Your Customization Order Has Been Accepted!</h2>`;
        descriptionHtml += `<p>Dear ${user.fullName || 'Customer'},</p>`;
        descriptionHtml += `<p>Your customization order has been accepted. Here are the details:</p>`;
        descriptionHtml += `<ul>`;
        descriptionHtml += `<li><strong>Product:</strong> ${customizeProduct ? customizeProduct.name : order.details.title || 'N/A'}</li>`;
        descriptionHtml += `<li><strong>Category:</strong> ${customizeProduct ? customizeProduct.category : 'N/A'}</li>`;
        descriptionHtml += `<li><strong>Description:</strong> ${order.details.description || customizeProduct?.description || 'N/A'}</li>`;
        descriptionHtml += `<li><strong>Quantity:</strong> ${order.details.quantity}</li>`;
        descriptionHtml += `<li><strong>Price:</strong> Rs. ${order.details.price}</li>`;
        descriptionHtml += `<li><strong>Instructions:</strong> ${customizeProduct?.customizationInstructions || ''}</li>`;
        if (order.details.options) {
          descriptionHtml += `<li><strong>Custom Options:</strong><ul>`;
          for (const [key, value] of Object.entries(order.details.options)) {
            descriptionHtml += `<li>${key}: ${value}</li>`;
          }
          descriptionHtml += `</ul></li>`;
        }
        descriptionHtml += `</ul>`;
        descriptionHtml += `<p>Thank you for choosing Wedding Aura!</p>`;
        await sendEmail({
          to: user.email,
          subject: 'Your Customization Order Accepted - Wedding Aura',
          html: descriptionHtml
        });
      }
    }

    order.status = action === 'accept' ? 'Accepted' : 'Rejected';
    order.updatedAt = Date.now();
    await order.save();

    // Send email to customer if order is rejected
    if (action === 'reject') {
      const Customize = require('../models/Customize');
      const { sendEmail } = require('../utils/emailService');
      let customizeProduct = null;
      if (order.details.customizeId) {
        customizeProduct = await Customize.findById(order.details.customizeId);
      } else if (order.details.title) {
        customizeProduct = await Customize.findOne({ name: order.details.title });
      }
      const user = await require('../models/User').findById(order.userId);
      if (user && user.email) {
        let descriptionHtml = `<h2>Your Customization Order Has Been Cancelled</h2>`;
        descriptionHtml += `<p>Dear ${user.fullName || 'Customer'},</p>`;
        descriptionHtml += `<p>We regret to inform you that your customization order for <strong>${customizeProduct ? customizeProduct.name : order.details.title || 'N/A'}</strong> has been cancelled.</p>`;
        descriptionHtml += `<p>If you have any questions, please contact our support team.</p>`;
        await sendEmail({
          to: user.email,
          subject: 'Your Customization Order Cancelled - Wedding Aura',
          html: descriptionHtml
        });
      }
    }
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
