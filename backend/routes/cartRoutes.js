const express = require('express');
const Cart = require('../models/Cart');
const Product = require('../models/Product');

const router = express.Router();

// Helper: ensure a basic userId present (in real apps use auth middleware)
function getUserId(req) {
	return req.body.userId || req.query.userId || req.headers['x-user-id'];
}

// GET /api/cart?userId=... -> all active cart items for user
router.get('/', async (req, res) => {
	try {
		const userId = getUserId(req);
		if (!userId) return res.status(400).json({ error: 'userId required' });
		const items = await Cart.find({ userId, status: 'Active' }).sort({ createdAt: -1 });
		res.json(items);
	} catch (err) {
		console.error('Cart GET error:', err);
		res.status(500).json({ error: 'Server error' });
	}
});

// POST /api/cart/add -> add or increment an item
// body: { userId, productId, quantity }
router.post('/add', async (req, res) => {
	try {
		const { userId, productId, quantity = 1 } = req.body;
		if (!userId || !productId) return res.status(400).json({ error: 'userId and productId required' });

		const product = await Product.findById(productId);
		if (!product) return res.status(404).json({ error: 'Product not found' });

		// Try to find existing active cart line for the user-product pair
		let line = await Cart.findOne({ userId, productId, status: 'Active' });
		if (line) {
			line.quantity += Number(quantity) || 1;
			await line.save();
			return res.json({ message: 'Cart updated', item: line });
		}

			line = new Cart({
				userId,
				productId,
				name: product.name,
				image: product.image,
				category: product.category,
				price: product.price,
				deliveryFee: product.deliveryFee || 0,
				description: product.description,
				location: product.location,
				quantity: Number(quantity) || 1,
			});
		await line.save();
		res.status(201).json({ message: 'Added to cart', item: line });
	} catch (err) {
		console.error('Cart ADD error:', err);
		res.status(500).json({ error: 'Server error' });
	}
});

// PATCH /api/cart/item/:id -> update quantity or status
router.patch('/item/:id', async (req, res) => {
	try {
		const { id } = req.params;
		const { quantity, status } = req.body;
		const line = await Cart.findById(id);
		if (!line) return res.status(404).json({ error: 'Cart item not found' });
		if (quantity !== undefined) line.quantity = Math.max(1, Number(quantity) || 1);
		if (status) line.status = status;
		await line.save();
		res.json({ message: 'Cart item updated', item: line });
	} catch (err) {
		console.error('Cart UPDATE error:', err);
		res.status(500).json({ error: 'Server error' });
	}
});

// DELETE /api/cart/item/:id -> remove (soft delete)
router.delete('/item/:id', async (req, res) => {
	try {
		const { id } = req.params;
		const line = await Cart.findById(id);
		if (!line) return res.status(404).json({ error: 'Cart item not found' });
		line.status = 'Removed';
		await line.save();
		res.json({ message: 'Cart item removed' });
	} catch (err) {
		console.error('Cart DELETE error:', err);
		res.status(500).json({ error: 'Server error' });
	}
});

// DELETE /api/cart/clear?userId=... -> clear all active items
router.delete('/clear', async (req, res) => {
	try {
		const userId = getUserId(req);
		if (!userId) return res.status(400).json({ error: 'userId required' });
		await Cart.updateMany({ userId, status: 'Active' }, { $set: { status: 'Removed' } });
		res.json({ message: 'Cart cleared' });
	} catch (err) {
		console.error('Cart CLEAR error:', err);
		res.status(500).json({ error: 'Server error' });
	}
});

module.exports = router;
