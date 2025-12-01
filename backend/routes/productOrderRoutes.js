const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const SECRET_KEY = 'weddingAura';

const Cart = require('../models/Cart');
const ProductOrder = require('../models/ProductOrders');

// Create a ProductOrder from the current user's active cart items
router.post('/create-from-cart', async (req, res) => {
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

    const Product = require('../models/Product');
    const items = [];
    for (const ci of cartItems) {
      let product = null;
      try {
        product = await Product.findById(ci.productId);
      } catch (e) {}
      if (!product || !product.vendorId) {
        continue;
      }
      let colorIdx = -1, varIdx = -1;
      let stockOk = false;
      if (product.stockType === 'simple') {
        colorIdx = product.simpleColors.findIndex(c => c.name === ci.color);
        if (colorIdx === -1) {
          colorIdx = product.simpleColors.findIndex(c => c.code === ci.color);
        }
        if (colorIdx !== -1) {
          const colorEntry = product.simpleColors[colorIdx];
          if (colorEntry.stock >= ci.quantity) {
            stockOk = true;
          }
        }
      } else if (product.stockType === 'variations') {
        varIdx = product.variations.findIndex(v => v.size === ci.size);
        if (varIdx !== -1) {
          colorIdx = product.variations[varIdx].colors.findIndex(c => c.name === ci.color);
          if (colorIdx === -1) {
            colorIdx = product.variations[varIdx].colors.findIndex(c => c.code === ci.color);
          }
          if (colorIdx !== -1) {
            const colorEntry = product.variations[varIdx].colors[colorIdx];
            if (colorEntry.stock >= ci.quantity) {
              stockOk = true;
            }
          }
        }
      }
      if (!stockOk) {
        continue;
      }
      items.push({
        productId: ci.productId,
        vendorId: product.vendorId,
        name: ci.name,
        image: ci.image,
        price: ci.price,
        quantity: ci.quantity,
        size: ci.size,
        color: ci.color,
        deliveryFee: ci.deliveryFee,
        description: ci.description,
        location: ci.location,
        lineTotal: (ci.price * ci.quantity) + (ci.deliveryFee || 0),
        vendorStatus: 'Pending',
        isOnSale: ci.isOnSale || false,
        salePercentage: ci.salePercentage || 0,
        basePrice: ci.basePrice || ci.price || 0,
      });
    }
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
        continue;
      }
      const price = ci.price;
      const quantity = ci.quantity || 1;
      const deliveryFee = ci.deliveryFee || 0;
      const lineTotal = (price * quantity) + deliveryFee;

      // --- STOCK VALIDATION & UPDATE ---
      let stockOk = false;
      if (product.stockType === 'simple') {
        // Try to match by name, then by code
        let colorIdx = product.simpleColors.findIndex(c => c.name === ci.color);
        console.log('Simple color match by name:', colorIdx);
        if (colorIdx === -1) {
          colorIdx = product.simpleColors.findIndex(c => c.code === ci.color);
          console.log('Simple color match by code:', colorIdx);
        }
        if (colorIdx !== -1) {
          const colorEntry = product.simpleColors[colorIdx];
          if (colorEntry.stock >= quantity) {
            stockOk = true;
          }
        }
      } else if (product.stockType === 'variations') {
        // Find variation by size, then color (try name, then code)
        const varIdx = product.variations.findIndex(v => v.size === ci.size);
        console.log('Variation match by size:', varIdx);
        if (varIdx !== -1) {
          let colorIdx = product.variations[varIdx].colors.findIndex(c => c.name === ci.color);
          console.log('Variation color match by name:', colorIdx);
          if (colorIdx === -1) {
            colorIdx = product.variations[varIdx].colors.findIndex(c => c.code === ci.color);
            console.log('Variation color match by code:', colorIdx);
          }
          if (colorIdx !== -1) {
            const colorEntry = product.variations[varIdx].colors[colorIdx];
            if (colorEntry.stock >= quantity) {
              stockOk = true;
            }
          }
        }
      }
      if (!stockOk) {
        return res.status(400).json({ error: `Not enough stock for product: ${product.name} (${ci.color}${ci.size ? ', ' + ci.size : ''})` });
      }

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

    const order = new ProductOrder({
      userId,
      items,
      totalPrice,
      status: 'Pending',
      notes: req.body.notes || ''
    });

    await order.save();
    await Cart.deleteMany({ userId, status: 'Active' });
    return res.status(201).json({ message: 'Order created from cart', order });
  } catch (err) {
    console.error('Create order from cart error:', err);
    return res.status(500).json({ error: 'Server error creating order from cart' });
  }
});


// Mark an order item as delivered (vendor action)
router.put('/item/:orderId/:itemId/delivered', async (req, res) => {
  try {
    const { orderId, itemId } = req.params;
    const order = await ProductOrder.findById(orderId);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    const item = order.items.id(itemId);
    if (!item) return res.status(404).json({ error: 'Order item not found' });
    if (item.vendorStatus === 'Delivered') return res.status(400).json({ error: 'Already marked as delivered' });
    // Only allow marking delivered for previously accepted items
    if (item.vendorStatus !== 'Accepted') return res.status(400).json({ error: 'Only accepted items can be marked delivered' });

    // update vendorStatus to Delivered
    item.vendorStatus = 'Delivered';

    // if all items are delivered, mark the order as Delivered
    const allDelivered = order.items.every(it => it.vendorStatus === 'Delivered');
    if (allDelivered) {
      order.status = 'Delivered';
    }

    await order.save();
    res.json({ message: 'Item marked as delivered', item, orderStatus: order.status });
  } catch (err) {
    console.error('Error marking item delivered:', err);
    res.status(500).json({ error: 'Server error marking item delivered' });
  }
});

// Mark an order item as undelivered (vendor action)
router.put('/item/:orderId/:itemId/undelivered', async (req, res) => {
  try {
    const { orderId, itemId } = req.params;
    const order = await ProductOrder.findById(orderId);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    const item = order.items.id(itemId);
    if (!item) return res.status(404).json({ error: 'Order item not found' });
    if (item.vendorStatus !== 'Delivered') return res.status(400).json({ error: 'Item is not marked as delivered' });
    // Allow undelivering if item was Delivered

    // revert vendorStatus back to Accepted when undelivering
    item.vendorStatus = 'Accepted';

    // if order was marked Delivered but now not all items are delivered, revert order.status
    const allDelivered = order.items.every(it => it.vendorStatus === 'Delivered');
    if (!allDelivered && order.status === 'Delivered') {
      order.status = 'Accepted';
    }

    await order.save();
    res.json({ message: 'Item marked as undelivered', item, orderStatus: order.status });
  } catch (err) {
    console.error('Error marking item undelivered:', err);
    res.status(500).json({ error: 'Server error marking item undelivered' });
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

    // --- STOCK DECREMENT ON ACCEPTANCE ---
    if (vendorStatus === 'Accepted') {
      const Product = require('../models/Product');
      const product = await Product.findById(item.productId);
      if (product) {
        if (product.stockType === 'simple') {
          let colorIdx = product.simpleColors.findIndex(c => c.name === item.color);
          if (colorIdx === -1) {
            colorIdx = product.simpleColors.findIndex(c => c.code === item.color);
          }
          if (colorIdx !== -1) {
            product.simpleColors[colorIdx].stock -= item.quantity;
            if (product.simpleColors[colorIdx].stock < 0) product.simpleColors[colorIdx].stock = 0;
          }
        } else if (product.stockType === 'variations') {
          const varIdx = product.variations.findIndex(v => v.size === item.size);
          if (varIdx !== -1) {
            let colorIdx = product.variations[varIdx].colors.findIndex(c => c.name === item.color);
            if (colorIdx === -1) {
              colorIdx = product.variations[varIdx].colors.findIndex(c => c.code === item.color);
            }
            if (colorIdx !== -1) {
              product.variations[varIdx].colors[colorIdx].stock -= item.quantity;
              if (product.variations[varIdx].colors[colorIdx].stock < 0) product.variations[varIdx].colors[colorIdx].stock = 0;
            }
          }
        }
        await product.save();
      }
    }

    // Check if all items are accepted or all rejected
    const allAccepted = order.items.every(it => it.vendorStatus === 'Accepted');
    const allRejected = order.items.every(it => it.vendorStatus === 'Rejected');
    if (allAccepted) {
      order.status = 'Accepted';
      await order.save();
      // Send email to customer
      const { sendEmail } = require('../utils/emailService');
      const User = require('../models/User');
      const user = await User.findById(order.userId);
      if (user && user.email) {
        let descriptionHtml = `<h2>Your Product Order Has Been Accepted!</h2>`;
        descriptionHtml += `<p>Dear ${user.fullName || 'Customer'},</p>`;
        descriptionHtml += `<p>Your product order has been accepted. Here are the details:</p>`;
        descriptionHtml += `<ul>`;
        for (const item of order.items) {
          descriptionHtml += `<li><strong>Product:</strong> ${item.name} | <strong>Quantity:</strong> ${item.quantity} | <strong>Price:</strong> Rs. ${item.price} | <strong>Color:</strong> ${item.color || ''} | <strong>Size:</strong> ${item.size || ''}</li>`;
        }
        descriptionHtml += `</ul>`;
        descriptionHtml += `<p>Total Price: <strong>Rs. ${order.totalPrice}</strong></p>`;
        descriptionHtml += `<p>Thank you for shopping with Wedding Aura!</p>`;
        await sendEmail({
          to: user.email,
          subject: 'Your Product Order Accepted - Wedding Aura',
          html: descriptionHtml
        });
      }
    } else if (allRejected) {
      order.status = 'Rejected';
      await order.save();
      // Send rejection email to customer
      const { sendEmail } = require('../utils/emailService');
      const User = require('../models/User');
      const user = await User.findById(order.userId);
      if (user && user.email) {
        let descriptionHtml = `<h2>Your Product Order Has Been Cancelled</h2>`;
        descriptionHtml += `<p>Dear ${user.fullName || 'Customer'},</p>`;
        descriptionHtml += `<p>We regret to inform you that your product order has been cancelled. Products:</p>`;
        descriptionHtml += `<ul>`;
        for (const item of order.items) {
          descriptionHtml += `<li><strong>Product:</strong> ${item.name}</li>`;
        }
        descriptionHtml += `</ul>`;
        descriptionHtml += `<p>If you have any questions, please contact our support team.</p>`;
        await sendEmail({
          to: user.email,
          subject: 'Your Product Order Cancelled - Wedding Aura',
          html: descriptionHtml
        });
      }
    } else {
      order.status = 'Pending';
      await order.save();
    }
    res.json({ message: 'Vendor status updated', item, orderStatus: order.status });
  } catch (err) {
    console.error('Error updating vendor status:', err);
    res.status(500).json({ error: 'Server error updating vendor status' });
  }
});

module.exports = router;