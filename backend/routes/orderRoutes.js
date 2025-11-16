const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Cart = require('../models/Cart');

// Create order from explicit items (fallback simple API)
router.post('/', async (req, res) => {
  try {
    const { items, paymentMethod, notes } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Items array required' });
    }
    const normalized = items.map(i => ({
      productId: i.productId,
      name: i.name,
      image: i.image,
      category: i.category,
      price: Number(i.price) || 0,
      quantity: Number(i.quantity) || 1
    }));
    const total = normalized.reduce((sum, it) => sum + (it.price * it.quantity), 0);
    const order = new Order({
      userId: req.body.userId,
      items: normalized,
      totalAmount: total,
      paymentMethod: paymentMethod || 'CashOnDelivery',
      notes
    });
    await order.save();
    return res.status(201).json({ message: 'Order placed', order });
  } catch (err) {
    console.error('Order create error:', err);
    return res.status(500).json({ error: 'Server error creating order' });
  }
});

// Create order from current cart (all Active entries)
router.post('/from-cart', async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ error: 'userId required' });
    const cartLines = await Cart.find({ userId, status: 'Active' });
    if (cartLines.length === 0) {
      return res.status(400).json({ error: 'Cart empty' });
    }
    const items = cartLines.map(c => ({
      productId: c.productId,
      name: c.name,
      image: c.image,
      category: c.category,
      price: c.price,
      quantity: c.quantity
    }));
    const total = items.reduce((s, i) => s + i.price * i.quantity, 0);
    const order = new Order({ userId, items, totalAmount: total });
    await order.save();
    // Mark cart lines as Ordered
    for (const line of cartLines) {
      line.status = 'Ordered';
      await line.save();
    }
    return res.status(201).json({ message: 'Order placed from cart', order });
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
    const orders = await Order.find({ userId }).sort({ createdAt: -1 });
    return res.json({ orders });
  } catch (err) {
    console.error('Fetch orders error:', err);
    return res.status(500).json({ error: 'Server error fetching orders' });
  }
});

module.exports = router;
