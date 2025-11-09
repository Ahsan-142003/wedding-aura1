
const express = require('express');
const Whishlist = require('../models/Whishlist');
const Product = require('../models/Product');
const Service = require('../models/Service');
const Rental = require('../models/Rental');
const Customize = require('../models/Customize');
const jwt = require('jsonwebtoken');

const router = express.Router();

// Helper: get user id from verified token or headers (same pattern as cartRoutes)
function getUserId(req) {
	return req.userId || req.body.userId || req.query.userId || req.headers['x-user-id'];
}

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

// GET /api/whishlist -> list saved wishlist items for authenticated user
router.get('/', verifyToken, async (req, res) => {
	try {
		const userId = req.userId;
		if (!userId) return res.status(401).json({ error: 'Login required' });
		const items = await Whishlist.find({ userId, status: 'Saved' }).sort({ createdAt: -1 });
		res.json(items);
	} catch (err) {
		console.error('Whishlist GET error:', err);
		res.status(500).json({ error: 'Server error' });
	}
});

// POST /api/whishlist/add -> add an item to wishlist
// body: { itemId, itemType }
router.post('/add', verifyToken, async (req, res) => {
	try {
		const { itemId, itemType } = req.body;
		const userId = req.userId;
		if (!userId) return res.status(401).json({ error: 'Login required' });
		if (!itemId || !itemType) return res.status(400).json({ error: 'itemId and itemType are required' });
		if (!['Product', 'Service', 'Rental', 'Customization'].includes(itemType)) return res.status(400).json({ error: 'itemType must be Product, Service, Rental, or Customization' });

			// Check if an entry already exists for this user+item (either Saved or previously Removed)
			const existing = await Whishlist.findOne({ userId, itemId, itemType });
			if (existing) {
				if (existing.status === 'Saved') {
					return res.status(200).json({ message: 'Already in wishlist', item: existing });
				}
				// previously removed -> reactivate and update snapshot fields
				existing.name = src.name || src.title || existing.name;
				existing.image = src.image || existing.image;
				existing.category = src.category || existing.category;
				existing.price = src.price || src.fee || existing.price;
				existing.deliveryFee = src.deliveryFee || existing.deliveryFee;
				existing.description = src.description || src.details || existing.description;
				existing.location = src.location || existing.location;
				existing.vendorId = src.vendorId || src.vendor || existing.vendorId;
				existing.metadata = Object.assign({}, existing.metadata || {}, { rating: src.rating, ratedBy: src.ratedBy });
				existing.status = 'Saved';
				await existing.save();
				return res.status(200).json({ message: 'Re-activated wishlist item', item: existing });
			}

		// Fetch source item and snapshot fields
		let SourceModel;
		if (itemType === 'Product') SourceModel = Product;
		else if (itemType === 'Service') SourceModel = Service;
		else if (itemType === 'Rental') SourceModel = Rental;
		else if (itemType === 'Customization') SourceModel = Customize;
		
		const src = await SourceModel.findById(itemId);
		if (!src) return res.status(404).json({ error: `${itemType} not found` });

		const snapshot = {
			userId,
			itemId: src._id,
			itemType,
			name: src.name || src.title || 'Untitled',
			image: src.image || '',
			category: src.category || '',
			price: src.price || src.fee || 0,
			deliveryFee: src.deliveryFee || 0,
			description: src.description || src.details || '',
			location: src.location || '',
			vendorId: src.vendorId || src.vendor || undefined,
			metadata: {
				// include any small useful extras
				rating: src.rating,
				ratedBy: src.ratedBy,
			}
		};

		const entry = new Whishlist(snapshot);
		await entry.save();
		res.status(201).json({ message: 'Added to wishlist', item: entry });
	} catch (err) {
		console.error('Whishlist ADD error:', err);
		res.status(500).json({ error: 'Server error' });
	}
});

// POST /api/whishlist/toggle -> toggle saved state for an item (add if missing, delete if exists)
// body: { itemId, itemType }
router.post('/toggle', verifyToken, async (req, res) => {
	try {
		const { itemId, itemType } = req.body;
		const userId = req.userId;
		if (!userId) return res.status(401).json({ error: 'Login required' });
		if (!itemId || !itemType) return res.status(400).json({ error: 'itemId and itemType are required' });
		if (!['Product', 'Service', 'Rental', 'Customization'].includes(itemType)) return res.status(400).json({ error: 'itemType must be Product, Service, Rental, or Customization' });

		// If entry exists, delete it (unlike)
		const existing = await Whishlist.findOne({ userId, itemId, itemType });
		if (existing) {
			await Whishlist.findByIdAndDelete(existing._id);
			return res.json({ action: 'removed' });
		}

		// Otherwise create snapshot and add
		let SourceModel;
		if (itemType === 'Product') SourceModel = Product;
		else if (itemType === 'Service') SourceModel = Service;
		else if (itemType === 'Rental') SourceModel = Rental;
		else if (itemType === 'Customization') SourceModel = Customize;
		
		const src = await SourceModel.findById(itemId);
		if (!src) return res.status(404).json({ error: `${itemType} not found` });

		const snapshot = {
			userId,
			itemId: src._id,
			itemType,
			name: src.name || src.title || 'Untitled',
			image: src.image || '',
			category: src.category || '',
			price: src.price || src.fee || 0,
			deliveryFee: src.deliveryFee || 0,
			description: src.description || src.details || '',
			location: src.location || '',
			vendorId: src.vendorId || src.vendor || undefined,
			metadata: {
				rating: src.rating,
				ratedBy: src.ratedBy,
			}
		};

		const entry = new Whishlist(snapshot);
		await entry.save();
		res.status(201).json({ action: 'added', item: entry });
	} catch (err) {
		console.error('Whishlist TOGGLE error:', err);
		res.status(500).json({ error: 'Server error' });
	}
});

// DELETE /api/whishlist/item/:id -> soft remove wishlist entry
router.delete('/item/:id', verifyToken, async (req, res) => {
	try {
		const { id } = req.params;
		const entry = await Whishlist.findById(id);
		if (!entry) return res.status(404).json({ error: 'Wishlist item not found' });
		// ensure owner
		if (String(entry.userId) !== String(req.userId)) return res.status(403).json({ error: 'Not allowed' });
		await Whishlist.findByIdAndDelete(id);
		res.json({ message: 'Wishlist item deleted' });
	} catch (err) {
		console.error('Whishlist DELETE error:', err);
		res.status(500).json({ error: 'Server error' });
	}
});

// DELETE /api/whishlist/item-by-itemid/:itemId?type=Service|Product -> soft remove by source itemId
router.delete('/item-by-itemid/:itemId', verifyToken, async (req, res) => {
	try {
		const { itemId } = req.params;
		const itemType = req.query.type;
		if (!itemType || !['Product', 'Service', 'Rental', 'Customization'].includes(itemType)) return res.status(400).json({ error: 'type query param required (Product, Service, Rental, or Customization)' });
		const userId = req.userId;
		const entry = await Whishlist.findOne({ userId, itemId, itemType, status: 'Saved' });
		if (!entry) return res.status(404).json({ error: 'Wishlist entry not found' });
		await Whishlist.findByIdAndDelete(entry._id);
		res.json({ message: 'Wishlist item deleted' });
	} catch (err) {
		console.error('Whishlist DELETE by itemId error:', err);
		res.status(500).json({ error: 'Server error' });
	}
});

// DELETE /api/whishlist/clear -> clear all saved items for the user
router.delete('/clear', verifyToken, async (req, res) => {
	try {
		const userId = req.userId;
		if (!userId) return res.status(401).json({ error: 'Login required' });
		await Whishlist.updateMany({ userId, status: 'Saved' }, { $set: { status: 'Removed' } });
		res.json({ message: 'Wishlist cleared' });
	} catch (err) {
		console.error('Whishlist CLEAR error:', err);
		res.status(500).json({ error: 'Server error' });
	}
});

module.exports = router;

