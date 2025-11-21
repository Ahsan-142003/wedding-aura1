const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const SECRET_KEY = 'weddingAura';

const Cart = require('../models/Cart');
const ProductOrder = require('../models/ProductOrders');

// Create a ProductOrder from the current user's active cart items
router.post('/create-from-cart', async (req, res) => {
  try {
    const auth = req.headers.authorization;
    if (!auth || !auth.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorized' });
    const token = auth.split(' ')[1];
    let payload;
    try {
      payload = jwt.verify(token, SECRET_KEY);
    } catch (err) {
      return res.status(401).json({ error: 'Invalid token' });
    }

    const userId = payload.id;
    // Fetch active cart items for user
    const cartItems = await Cart.find({ userId, status: 'Active' });
    if (!cartItems || cartItems.length === 0) {
      return res.status(400).json({ error: 'No active cart items to create order from' });
    }

    // Build order items snapshot
    const items = cartItems.map(ci => ({
      cartId: ci._id,
      productId: ci.productId,
      name: ci.name,
      image: ci.image,
      category: ci.category,
      price: ci.price,
      deliveryFee: ci.deliveryFee || 0,
      quantity: ci.quantity || 1,
      size: ci.size,
      color: ci.color,
      description: ci.description,
      location: ci.location
    }));

    // Compute basic totals (model will recompute lineSubtotal and grandTotal on save)
    const subtotal = items.reduce((s, it) => s + ((Number(it.price) || 0) * (Number(it.quantity) || 1)), 0);
    const deliveryTotal = items.reduce((s, it) => s + (Number(it.deliveryFee) || 0), 0);

    const order = new ProductOrder({
      userId,
      items,
      subtotal,
      deliveryTotal,
      tax: 0,
      discount: 0,
      grandTotal: subtotal + deliveryTotal,
      payment: { method: 'cash_on_delivery', status: 'Pending', amountPaid: 0 },
      shipping: {},
      notes: req.body.notes || ''
    });

    await order.save();

    // Remove cart items after creating the order
    await Cart.deleteMany({ userId, status: 'Active' });

    return res.status(201).json({ message: 'Order created from cart', order });
  } catch (err) {
    console.error('Create order from cart error:', err);
    return res.status(500).json({ error: 'Server error creating order from cart' });
  }
});

module.exports = router;


const Cart = require('../models/Cart');
const ProductOrder = require('../models/ProductOrders');

// Create a ProductOrder from the current user's active cart items
router.post('/create-from-cart', async (req, res) => {
  try {
    const auth = req.headers.authorization;
    if (!auth || !auth.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorized' });
    const token = auth.split(' ')[1];
    let payload;
    try {
      payload = jwt.verify(token, SECRET_KEY);
    } catch (err) {
      return res.status(401).json({ error: 'Invalid token' });
    }

    const userId = payload.id;
    // Fetch active cart items for user
    const cartItems = await Cart.find({ userId, status: 'Active' });
    if (!cartItems || cartItems.length === 0) {
      return res.status(400).json({ error: 'No active cart items to create order from' });
    }

    // Build order items snapshot
    const items = cartItems.map(ci => ({
      cartId: ci._id,
      productId: ci.productId,
      name: ci.name,
      image: ci.image,
      category: ci.category,
      price: ci.price,
      deliveryFee: ci.deliveryFee || 0,
      quantity: ci.quantity || 1,
      size: ci.size,
      color: ci.color,
      description: ci.description,
      location: ci.location
    }));

    // Compute basic totals (model will recompute lineSubtotal and grandTotal on save)
    const subtotal = items.reduce((s, it) => s + ((Number(it.price) || 0) * (Number(it.quantity) || 1)), 0);
    const deliveryTotal = items.reduce((s, it) => s + (Number(it.deliveryFee) || 0), 0);

    const order = new ProductOrder({
      userId,
      items,
      subtotal,
      deliveryTotal,
      tax: 0,
      discount: 0,
      grandTotal: subtotal + deliveryTotal,
      payment: { method: 'cash_on_delivery', status: 'Pending', amountPaid: 0 },
      shipping: {},
      notes: req.body.notes || ''
    });

    await order.save();

    // Remove cart items after creating the order
    await Cart.deleteMany({ userId, status: 'Active' });

    return res.status(201).json({ message: 'Order created from cart', order });
  } catch (err) {
    console.error('Create order from cart error:', err);
    return res.status(500).json({ error: 'Server error creating order from cart' });
  }
});

module.exports = router;