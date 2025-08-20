const express = require('express');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const jwt = require('jsonwebtoken');

const router = express.Router();

// Helper: ensure a basic userId present (in real apps use auth middleware)
function getUserId(req) {
	// Prefer userId from verified token if present
	return req.userId || req.body.userId || req.query.userId || req.headers['x-user-id'];
}

// Inline auth middleware (no separate middleware folder)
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

// GET /api/cart -> all active cart items for the authenticated user
router.get('/', verifyToken, async (req, res) => {
	try {
	const userId = req.userId;
	if (!userId) return res.status(401).json({ error: 'Login required' });
		const items = await Cart.find({ userId, status: 'Active' }).sort({ createdAt: -1 });
		res.json(items);
	} catch (err) {
		console.error('Cart GET error:', err);
		res.status(500).json({ error: 'Server error' });
	}
});

// POST /api/cart/add -> add or increment an item
// body: { userId, productId, quantity }
router.post('/add', verifyToken, async (req, res) => {
	try {
	const { productId, quantity = 1 } = req.body;
	const userId = req.userId;
	if (!userId) return res.status(401).json({ error: 'Login required' });
	if (!productId) return res.status(400).json({ error: 'productId required' });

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
router.patch('/item/:id', verifyToken, async (req, res) => {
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
router.delete('/item/:id', verifyToken, async (req, res) => {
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

// DELETE /api/cart/clear -> clear all active items for the authenticated user
router.delete('/clear', verifyToken, async (req, res) => {
	try {
	const userId = req.userId;
	if (!userId) return res.status(401).json({ error: 'Login required' });
		await Cart.updateMany({ userId, status: 'Active' }, { $set: { status: 'Removed' } });
		res.json({ message: 'Cart cleared' });
	} catch (err) {
		console.error('Cart CLEAR error:', err);
		res.status(500).json({ error: 'Server error' });
	}
});

module.exports = router;
