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


    // Build order items snapshot with vendorId and only relevant fields
    // Fetch product details for each cart item to get vendorId and up-to-date info
    const Product = require('../models/Product');

    const items = [];
    for (const ci of cartItems) {
      let product = null;
      try {
        product = await Product.findById(ci.productId);
      } catch (e) {}
      if (!product || !product.vendorId) {
        // Optionally: return res.status(400).json({ error: `Product not found for cart item: ${ci.productId}` });
        continue; // skip this cart item
      }
      const price = ci.price;
      const quantity = ci.quantity || 1;
      const deliveryFee = ci.deliveryFee || 0;
      const lineTotal = (price * quantity) + deliveryFee;
      items.push({
        productId: ci.productId,
        vendorId: product.vendorId,
        name: ci.name,
        image: ci.image,
        price,
        quantity,
        size: ci.size,
        color: ci.color,
        deliveryFee,
        description: ci.description,
        location: ci.location,
        lineTotal,
        vendorStatus: 'Pending',
        isOnSale: ci.isOnSale || false,
        salePercentage: ci.salePercentage || 0,
        basePrice: ci.basePrice || ci.price || 0,
      });
    }

    if (items.length === 0) {
      return res.status(400).json({ error: 'No valid products found in cart to create order.' });
    }

    // Calculate total price for the order
    const totalPrice = items.reduce((sum, item) => sum + (item.lineTotal || 0), 0);

    // Compute basic totals (model will recompute lineSubtotal and grandTotal on save)
    const subtotal = items.reduce((s, it) => s + ((Number(it.price) || 0) * (Number(it.quantity) || 1)), 0);
    const deliveryTotal = items.reduce((s, it) => s + (Number(it.deliveryFee) || 0), 0);

    const order = new ProductOrder({
      userId,
      items,
      totalPrice,
      status: 'Pending',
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







// Get all product orders for a vendor (all items where vendorId matches)
router.get('/vendor/:vendorId', async (req, res) => {
  try {
    const vendorId = req.params.vendorId;
    // Find all orders where at least one item belongs to this vendor, and populate user info
    const orders = await ProductOrder.find({
      'items.vendorId': vendorId
    }).populate('userId', 'fullName email');
    // Optionally, filter items to only those for this vendor
    const filteredOrders = orders.map(order => {
      const vendorItems = order.items.filter(item => String(item.vendorId) === String(vendorId));
      return {
        ...order.toObject(),
        items: vendorItems
      };
    });
    res.json(filteredOrders);
  } catch (err) {
    console.error('Error fetching vendor product orders:', err);
    res.status(500).json({ error: 'Server error fetching vendor product orders' });
  }
});

// Update vendor status for a specific order item (accept/reject/fulfill)
router.put('/item/:orderId/:itemId/status', async (req, res) => {
  try {
    const { orderId, itemId } = req.params;
    const { vendorStatus, vendorMessage } = req.body;
    // Find the order and update the specific item
    const order = await ProductOrder.findById(orderId);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    const item = order.items.id(itemId);
    if (!item) return res.status(404).json({ error: 'Order item not found' });
    item.vendorStatus = vendorStatus;
    if (vendorMessage !== undefined) item.vendorMessage = vendorMessage;
    item.vendorRespondedAt = new Date();

    // Check if all items are accepted or all rejected
    const allAccepted = order.items.every(it => it.vendorStatus === 'Accepted');
    const allRejected = order.items.every(it => it.vendorStatus === 'Rejected');
    if (allAccepted) {
      order.status = 'Accepted';
    } else if (allRejected) {
      order.status = 'Rejected';
    } else {
      order.status = 'Pending';
    }

    await order.save();
    res.json({ message: 'Vendor status updated', item, orderStatus: order.status });
  } catch (err) {
    console.error('Error updating vendor status:', err);
    res.status(500).json({ error: 'Server error updating vendor status' });
  }
});

module.exports = router;