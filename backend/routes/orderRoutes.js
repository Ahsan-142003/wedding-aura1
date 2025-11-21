const express = require('express');
const router = express.Router();
const Cart = require('../models/Cart');
const ProductOrder = require('../models/ProductOrders');
const jwt = require('jsonwebtoken');
const SECRET_KEY = process.env.JWT_SECRET || 'weddingAura';

// Create order: accepts explicit items OR (if items omitted) builds order from authenticated user's cart
router.post('/', async (req, res) => {
  try {
    console.debug('[OrderCreate] headers.authorization=', !!req.headers.authorization);
    let { items, payment, shipping, notes } = req.body;

    // Determine userId from body or JWT
    let userId = req.body.userId || null;
    if (!userId) {
      const authHeader = req.headers.authorization || '';
      const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
      if (token) {
        try {
          const payload = jwt.verify(token, SECRET_KEY);
          userId = payload && payload.id ? payload.id : null;
        } catch (err) {
          console.warn('[OrderCreate] JWT verify failed', err && err.message);
        }
      }
    }

    // If items not provided, build from cart and always set vendorId from Product
    if (!Array.isArray(items) || items.length === 0) {
      if (!userId) return res.status(400).json({ error: 'User not identified and no items provided' });
      const cartLines = await Cart.find({ userId, status: 'Active' });
      if (!cartLines || cartLines.length === 0) return res.status(400).json({ error: 'Cart is empty' });
      const Product = require('../models/Product');
      items = [];
      for (const c of cartLines) {
        let product = null;
        try {
          product = await Product.findById(c.productId);
        } catch (e) {}
        if (!product || !product.vendorId) continue;
        items.push({
          productId: c.productId,
          vendorId: product.vendorId,
          name: c.name,
          image: c.image,
          price: Number(c.price || 0),
          quantity: Number(c.quantity || 1),
          size: c.size,
          color: c.color,
          deliveryFee: c.deliveryFee || 0,
          description: c.description,
          location: c.location,
          lineTotal: (Number(c.price || 0) * Number(c.quantity || 1)) + (c.deliveryFee || 0),
          vendorStatus: 'Pending',
        });
      }
      if (items.length === 0) return res.status(400).json({ error: 'No valid products in cart to create order.' });
    }

    const totalPrice = items.reduce((sum, item) => sum + (item.lineTotal || 0), 0);
    const pOrder = new ProductOrder({
      userId,
      items,
      totalPrice,
      status: 'Pending',
      notes
    });

    await pOrder.save();
    console.info('[OrderCreate] created ProductOrder', pOrder._id.toString());

    // Mark underlying cart lines as Ordered where applicable
    try {
      for (const it of pOrder.items) {
        if (it.cartId) {
          await Cart.findByIdAndUpdate(it.cartId, { status: 'Ordered' });
        }
      }
    } catch (e) {
      console.warn('[OrderCreate] failed to mark cart lines Ordered', e && e.message);
    }

    return res.status(201).json(pOrder);
  } catch (err) {
    console.error('Order create error:', err);
    return res.status(500).json({ error: 'Server error creating order' });
  }
});

// Snapshot current user's cart into a ProductOrder (convenience endpoint)
router.post('/from-cart', async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ error: 'userId required' });
    const cartLines = await Cart.find({ userId, status: 'Active' });
    if (!cartLines || cartLines.length === 0) return res.status(400).json({ error: 'Cart empty' });
    const items = cartLines.map(c => ({
      cartId: c._id,
      productId: c.productId,
      vendorId: c.vendorId,
      name: c.name,
      image: c.image,
      category: c.category,
      price: Number(c.price || 0),
      deliveryFee: 200,
      quantity: Number(c.quantity || 1),
      size: c.size,
      color: c.color
    }));

    const pOrder = new ProductOrder({ userId, items });
    await pOrder.save();

    for (const line of cartLines) {
      line.status = 'Ordered';
      await line.save();
    }

    return res.status(201).json(pOrder);
  } catch (err) {
    console.error('Order from cart error:', err);
    return res.status(500).json({ error: 'Server error creating order from cart' });
  }
});

// Get my orders
router.get('/me', async (req, res) => {
  try {
    const userId = req.query.userId;
    if (!userId) return res.status(400).json({ error: 'userId query required' });
    const orders = await ProductOrder.find({ userId }).sort({ createdAt: -1 });
    return res.json({ orders });
  } catch (err) {
    console.error('Fetch orders error:', err);
    return res.status(500).json({ error: 'Server error fetching orders' });
  }
});

module.exports = router;
