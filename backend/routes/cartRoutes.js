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
		let items = await Cart.find({ userId, status: 'Active' }).sort({ createdAt: -1 });
		// Attach current stock for each item
		items = await Promise.all(items.map(async (item) => {
			const Product = require('../models/Product');
			const product = await Product.findById(item.productId);
			let availableStock = 0;
			if (product) {
				if (product.stockType === 'simple') {
					const colorEntry = product.simpleColors.find(c => String(c.name) === String(item.color) || String(c.code) === String(item.color));
					availableStock = colorEntry ? colorEntry.stock : 0;
				} else if (product.stockType === 'variations') {
					const variation = product.variations.find(v => String(v.size) === String(item.size));
					if (variation) {
						const colorEntry = variation.colors.find(c => String(c.name) === String(item.color) || String(c.code) === String(item.color));
						availableStock = colorEntry ? colorEntry.stock : 0;
					}
				}
			}
			return {
				...item.toObject(),
				stock: availableStock
			};
		}));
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
	// Accept multiple frontend payload shapes: `size`/`color` or `selectedSize`/`selectedColor`.
	const { productId, quantity = 1, price: requestedPrice } = req.body;
	let size = req.body.size || req.body.selectedSize || req.body.selected_size || null;
	// color may be passed as name or code; prefer explicit `color`, then `selectedColor`, then `selectedColorCode`.
	let color = req.body.color || req.body.selectedColor || req.body.selectedColorCode || req.body.colorCode || null;
	const userId = req.userId;
	if (!userId) return res.status(401).json({ error: 'Login required' });
	if (!productId) return res.status(400).json({ error: 'productId required' });

		const product = await Product.findById(productId);
		if (!product) return res.status(404).json({ error: 'Product not found' });

		// Determine the correct price for the selected options (if provided)
		let selectedPrice = undefined;
		if (requestedPrice !== undefined && requestedPrice !== null) {
			selectedPrice = Number(requestedPrice) || 0;
		} else {
			// default to product basePrice / virtual price
			selectedPrice = product.basePrice || product.price || 0;
			// If a size is selected, look into variations
			if (size && Array.isArray(product.variations)) {
				const variation = product.variations.find(v => String(v.size) === String(size));
				if (variation) {
					if (color && Array.isArray(variation.colors)) {
						const colorEntry = variation.colors.find(c => String(c.name) === String(color) || String(c.code) === String(color));
						if (colorEntry && (colorEntry.price !== undefined && colorEntry.price !== null)) {
							selectedPrice = colorEntry.price;
						}
					} else if (variation.colors && variation.colors.length > 0) {
						// no color specified; try to use first color price if present
						const first = variation.colors.find(c => c.price !== undefined && c.price !== null) || variation.colors[0];
						if (first && first.price) selectedPrice = first.price;
					}
					// variation-level price fallback
					if ((variation.price || variation.price === 0) && selectedPrice === (product.basePrice || product.price || 0)) {
						selectedPrice = variation.price;
					}
				}
			} else if (color && Array.isArray(product.simpleColors)) {
				const colorEntry = product.simpleColors.find(c => String(c.name) === String(color) || String(c.code) === String(color));
				if (colorEntry && (colorEntry.price !== undefined && colorEntry.price !== null)) {
					selectedPrice = colorEntry.price;
				}
			}
		}

		// Apply sale to selected price
		const isOnSale = product.isOnSale || false;
		const salePercentage = Number(product.salePercentage) || 0;
		if (isOnSale && salePercentage > 0) {
			selectedPrice = Math.round(selectedPrice * (1 - salePercentage / 100));
		}

		// If frontend did not provide any selection, auto-pick a sensible default
		// so cart lines still capture the variant info (helps quick-add from listings)
		if (!size && !color) {
			if (product.stockType === 'variations' && Array.isArray(product.variations) && product.variations.length > 0) {
				const firstVar = product.variations[0];
				if (firstVar) {
					size = firstVar.size || size;
					if (Array.isArray(firstVar.colors) && firstVar.colors.length > 0) {
						const fc = firstVar.colors[0];
						color = fc.name || fc.code || color;
						if ((fc.price !== undefined && fc.price !== null) && (selectedPrice === undefined || selectedPrice === (product.basePrice || product.price || 0))) {
							selectedPrice = fc.price;
						}
					}
					// variation-level price fallback
					if ((firstVar.price || firstVar.price === 0) && (selectedPrice === undefined || selectedPrice === (product.basePrice || product.price || 0))) {
						selectedPrice = firstVar.price;
					}
				}
			} else if (product.stockType === 'simple' && Array.isArray(product.simpleColors) && product.simpleColors.length > 0) {
				const sc = product.simpleColors[0];
				color = sc.name || sc.code || color;
				if ((sc.price !== undefined && sc.price !== null) && (selectedPrice === undefined || selectedPrice === (product.basePrice || product.price || 0))) {
					selectedPrice = sc.price;
				}
			}
		}

		// Try to find existing active cart line for the user-product pair
		// If size/color were provided, match by those selections as well so different variants become different cart lines
		const criteria = { userId, productId, status: 'Active' };
		if (size) criteria.size = size;
		if (color) criteria.color = color;
		let line = await Cart.findOne(criteria);
		let availableStock = 0;
		if (product.stockType === 'simple') {
			const colorEntry = product.simpleColors.find(c => String(c.name) === String(color) || String(c.code) === String(color));
			availableStock = colorEntry ? colorEntry.stock : 0;
		} else if (product.stockType === 'variations') {
			const variation = product.variations.find(v => String(v.size) === String(size));
			if (variation) {
				const colorEntry = variation.colors.find(c => String(c.name) === String(color) || String(c.code) === String(color));
				availableStock = colorEntry ? colorEntry.stock : 0;
			}
		}
		if (line) {
			const newQuantity = line.quantity + (Number(quantity) || 1);
			if (newQuantity > availableStock) {
				return res.status(400).json({ error: `Not enough stock. Only ${availableStock} available.` });
			}
			line.quantity = newQuantity;
			// update price to selectedPrice in case selection changed
			if (selectedPrice !== undefined && selectedPrice !== null) line.price = selectedPrice;
			await line.save();
			return res.json({ message: 'Cart updated', item: line });
		}

			if ((Number(quantity) || 1) > availableStock) {
				return res.status(400).json({ error: `Not enough stock. Only ${availableStock} available.` });
			}
			line = new Cart({
				userId,
				productId,
				name: product.name,
				image: product.image,
				category: product.category,
				price: (selectedPrice !== undefined && selectedPrice !== null) ? selectedPrice : (product.price || product.basePrice || 0),
				deliveryFee: product.deliveryFee || 0,
				description: product.description,
				location: product.location,
				quantity: Number(quantity) || 1,
				isOnSale: product.isOnSale || false,
				salePercentage: product.salePercentage || 0,
				basePrice: product.basePrice || product.price || 0,
			});

			// attach selected options only if provided
			if (size) line.size = size;
			if (color) line.color = color;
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

// DELETE /api/cart/item/:id -> hard delete the cart item from DB
router.delete('/item/:id', verifyToken, async (req, res) => {
	try {
		const { id } = req.params;
		const line = await Cart.findByIdAndDelete(id);
		if (!line) return res.status(404).json({ error: 'Cart item not found' });
		res.json({ message: 'Cart item deleted', item: line });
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
		// Mark active items as Removed (soft-clear)
		await Cart.updateMany({ userId, status: 'Active' }, { $set: { status: 'Removed' } });
		res.json({ message: 'Cart cleared' });
	} catch (err) {
		console.error('Cart CLEAR error:', err);
		res.status(500).json({ error: 'Server error' });
	}
});

// DELETE /api/cart/purge-removed -> hard delete all items with status 'Removed' for the authenticated user
router.delete('/purge-removed', verifyToken, async (req, res) => {
	try {
		const userId = req.userId;
		if (!userId) return res.status(401).json({ error: 'Login required' });

		const result = await Cart.deleteMany({ userId, status: 'Removed' });
		res.json({ message: 'Removed items purged', deletedCount: result.deletedCount });
	} catch (err) {
		console.error('Purge removed items error:', err);
		res.status(500).json({ error: 'Server error' });
	}
});

module.exports = router;
