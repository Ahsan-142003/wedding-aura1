const express = require('express');
const multer = require('multer');
const Product = require('../models/Product');
const router = express.Router();
const path = require('path');
const fs = require('fs');

// Mirror serviceRoutes style
const storage = multer.diskStorage({
	destination: function (req, file, cb) {
		cb(null, 'uploads/products/');
	},
	filename: function (req, file, cb) {
		cb(null, Date.now() + '-' + file.originalname);
	}
});

const fileFilter = (req, file, cb) => {
	const allowedTypes = /jpeg|jpg|png|webp/; // same as services
	const ext = path.extname(file.originalname).toLowerCase();
	if (allowedTypes.test(ext)) {
		cb(null, true);
	} else {
		cb(new Error('Only image files are allowed!'), false);
	}
};

// Ensure folder exists
if (!fs.existsSync('uploads/products')) {
	fs.mkdirSync('uploads/products', { recursive: true });
}

const upload = multer({ storage, fileFilter });

// Add product (same pattern as /services/add)
router.post(
	'/add',
	upload.fields([
		{ name: 'image', maxCount: 1 },
		{ name: 'gallery', maxCount: 10 }
	]),
	async (req, res) => {
		try {
			const coverImage = req.files['image'] ? req.files['image'][0].filename : null;
			const galleryImages = req.files['gallery'] ? req.files['gallery'].map(f => f.filename) : [];

			const coverImageUrl = coverImage ? `/uploads/products/${coverImage}` : '';
			const galleryUrls = galleryImages.map(fname => `/uploads/products/${fname}`);

			if (!coverImageUrl) {
				return res.status(400).json({ error: 'Cover image required' });
			}

			console.log('Creating product for vendorId:', req.body.vendorId);
			const newProduct = new Product({
				vendorId: req.body.vendorId,
				name: req.body.name,
				category: req.body.category,
				price: Number(req.body.price),
				description: req.body.description,
				location: req.body.location,
				image: coverImageUrl,
				gallery: galleryUrls,
				stock: Number(req.body.stock || 0),
				deliveryFee: req.body.deliveryFee ? Number(req.body.deliveryFee) : undefined
			});

			await newProduct.save();
			res.status(201).json(newProduct);
		} catch (error) {
			console.error('Error saving product:', error);
			res.status(500).json({ error: 'Failed to save product', details: error.message });
		}
	}
);

	// Root POST (fallback) -> behaves same as /add so existing clients using /api/products still work
	router.post(
		'/',
		upload.fields([
			{ name: 'image', maxCount: 1 },
			{ name: 'gallery', maxCount: 10 }
		]),
		async (req, res) => {
			try {
				const coverImage = req.files['image'] ? req.files['image'][0].filename : null;
				const galleryImages = req.files['gallery'] ? req.files['gallery'].map(f => f.filename) : [];

				const coverImageUrl = coverImage ? `/uploads/products/${coverImage}` : '';
				const galleryUrls = galleryImages.map(fname => `/uploads/products/${fname}`);

				if (!coverImageUrl) {
					return res.status(400).json({ error: 'Cover image required' });
				}

				const newProduct = new Product({
					vendorId: req.body.vendorId,
					name: req.body.name,
					category: req.body.category,
					price: Number(req.body.price),
					description: req.body.description,
					location: req.body.location,
					image: coverImageUrl,
					gallery: galleryUrls,
					stock: Number(req.body.stock || 0),
					deliveryFee: req.body.deliveryFee ? Number(req.body.deliveryFee) : undefined
				});

				await newProduct.save();
				res.status(201).json(newProduct);
			} catch (error) {
				console.error('Error saving product:', error);
				res.status(500).json({ error: 'Failed to save product', details: error.message });
			}
		}
	);

// Get all products
router.get('/', async (req, res) => {
	try {
		const filter = req.query.vendorId ? { vendorId: req.query.vendorId } : {};
		// Debug log only when explicitly enabled
		if (process.env.DEBUG_PRODUCTS === 'true') console.log('Fetching products with filter:', filter);
		const products = await Product.find(filter);
		if (process.env.DEBUG_PRODUCTS === 'true') console.log('Products found:', products.length);
		res.json(products);
	} catch (err) {
		console.error('Error fetching products:', err);
		res.status(500).json({ message: 'Server error', error: err.message });
	}
});

// Get all categories (above /:id like in services)
router.get('/categories', async (req, res) => {
	try {
		const categories = await Product.distinct('category');
		res.json(categories);
	} catch (err) {
		console.error('Error fetching categories:', err);
		res.status(500).json({ message: 'Server error', error: err.message });
	}
});

// Get product by ID
router.get('/:id', async (req, res) => {
	try {
		const product = await Product.findById(req.params.id);
		if (!product) return res.status(404).json({ message: 'Product not found' });
		res.json(product);
	} catch (err) {
		console.error(err);
		res.status(500).json({ message: 'Server error' });
	}
});

// Update product by ID
router.put('/:id', upload.fields([
	{ name: 'image', maxCount: 1 },
	{ name: 'gallery', maxCount: 10 }
]), async (req, res) => {
	try {
		const productId = req.params.id;
		const product = await Product.findById(productId);
		if (!product) return res.status(404).json({ message: 'Product not found' });

		// Basic fields
		product.name = req.body.name || product.name;
		product.category = req.body.category || product.category;
		product.price = req.body.price || product.price;
		product.description = req.body.description || product.description;
		product.location = req.body.location || product.location;
		if (req.body.stock !== undefined) product.stock = req.body.stock;
		if (req.body.deliveryFee !== undefined && req.body.deliveryFee !== '') product.deliveryFee = req.body.deliveryFee;

		// Update images
		if (req.files['image']) {
			product.image = '/uploads/products/' + req.files['image'][0].filename;
		}
		else if (req.body.removeImage === 'true') {
			product.image = '';
		}
		if (req.files['gallery'] && req.files['gallery'].length > 0) {
			product.gallery = req.files['gallery'].map(file => '/uploads/products/' + file.filename);
		} else if (req.body.retainGallery) {
			// retain subset passed from client when no new gallery uploaded
			try {
				const retain = JSON.parse(req.body.retainGallery);
				if (Array.isArray(retain)) {
					product.gallery = retain;
				}
			} catch (e) {
				console.warn('Failed to parse retainGallery', e.message);
			}
		}

		await product.save();
		res.json({ message: 'Product updated successfully', product });
	} catch (err) {
		console.error(err);
		res.status(500).json({ message: 'Server error', error: err.message });
	}
});

// Delete product by ID
router.delete('/:id', async (req, res) => {
	try {
		const product = await Product.findByIdAndDelete(req.params.id);
		if (!product) {
			return res.status(404).json({ message: 'Product not found' });
		}
		res.status(200).json({ message: 'Product deleted successfully' });
	} catch (error) {
		console.error('Error deleting product:', error);
		res.status(500).json({ message: 'Server error', error: error.message });
	}
});

// Get products by category
router.get('/category/:category', async (req, res) => {
	try {
		const category = decodeURIComponent(req.params.category);
		const products = await Product.find({ category });
		res.json(products);
	} catch (err) {
		console.error('Error fetching products by category:', err);
		res.status(500).json({ message: 'Server error', error: err.message });
	}
});

module.exports = router;
