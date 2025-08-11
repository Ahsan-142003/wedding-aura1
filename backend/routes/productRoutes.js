const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Product = require('../models/Product');

const router = express.Router();

// Ensure uploads/products directory exists
const uploadDir = path.join('uploads', 'products');
if (!fs.existsSync(uploadDir)) {
	fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
	destination: function(req, file, cb) {
		cb(null, uploadDir + '/');
	},
	filename: function(req, file, cb) {
		cb(null, Date.now() + '-' + file.originalname.replace(/\s+/g,'_'));
	}
});

const fileFilter = (req, file, cb) => {
	const allowed = /jpeg|jpg|png|webp|avif/;
	const ext = path.extname(file.originalname).toLowerCase();
	if (allowed.test(ext)) return cb(null, true);
	cb(new Error('Only image files are allowed'));
};

const upload = multer({ storage, fileFilter });

// Create product (support both /add and root POST)
const createHandlers = upload.fields([
	{ name: 'image', maxCount: 1 },
	{ name: 'gallery', maxCount: 10 }
]);

router.post('/add', createHandlers, async (req, res) => {
	try {
		const cover = req.files['image'] ? req.files['image'][0].filename : null;
		if (!cover) return res.status(400).json({ error: 'Cover image required' });
		const gallery = req.files['gallery'] ? req.files['gallery'].map(f => f.filename) : [];

		const product = new Product({
			name: req.body.name,
			category: req.body.category,
			price: Number(req.body.price),
			description: req.body.description,
			location: req.body.location,
			image: `/uploads/products/${cover}`,
			gallery: gallery.map(f => `/uploads/products/${f}`),
			stock: Number(req.body.stock || 0),
			deliveryFee: req.body.deliveryFee ? Number(req.body.deliveryFee) : undefined
		});

		await product.save();
		res.status(201).json(product);
	} catch (err) {
		console.error('Error adding product:', err);
		res.status(500).json({ error: 'Failed to add product', details: err.message });
	}
});

router.post('/', createHandlers, async (req, res) => {
	try {
		const cover = req.files['image'] ? req.files['image'][0].filename : null;
		if (!cover) return res.status(400).json({ error: 'Cover image required' });
		const gallery = req.files['gallery'] ? req.files['gallery'].map(f => f.filename) : [];

		const product = new Product({
			name: req.body.name,
			category: req.body.category,
			price: Number(req.body.price),
			description: req.body.description,
			location: req.body.location,
			image: `/uploads/products/${cover}`,
			gallery: gallery.map(f => `/uploads/products/${f}`),
			stock: Number(req.body.stock || 0),
			deliveryFee: req.body.deliveryFee ? Number(req.body.deliveryFee) : undefined
		});

		await product.save();
		res.status(201).json(product);
	} catch (err) {
		console.error('Error adding product:', err);
		res.status(500).json({ error: 'Failed to add product', details: err.message });
	}
});
router.post('/add', upload.fields([
	{ name: 'image', maxCount: 1 },
	{ name: 'gallery', maxCount: 10 }
]), async (req, res) => {
	try {
		const cover = req.files['image'] ? req.files['image'][0].filename : null;
		if (!cover) return res.status(400).json({ error: 'Cover image required' });
		const gallery = req.files['gallery'] ? req.files['gallery'].map(f => f.filename) : [];

		const product = new Product({
			name: req.body.name,
			category: req.body.category,
			price: Number(req.body.price),
			description: req.body.description,
			location: req.body.location,
			image: `/uploads/products/${cover}`,
			gallery: gallery.map(f => `/uploads/products/${f}`),
			stock: Number(req.body.stock || 0),
			deliveryFee: req.body.deliveryFee ? Number(req.body.deliveryFee) : undefined
		});

		await product.save();
		res.status(201).json(product);
	} catch (err) {
		console.error('Error adding product:', err);
		res.status(500).json({ error: 'Failed to add product', details: err.message });
	}
});

// Get all products
router.get('/', async (req, res) => {
	try {
		const products = await Product.find({}).sort({ createdAt: -1 });
		res.json(products);
	} catch (err) {
		res.status(500).json({ error: 'Failed to fetch products' });
	}
});

// Get by id
router.get('/:id', async (req, res) => {
	try {
		const product = await Product.findById(req.params.id);
		if (!product) return res.status(404).json({ error: 'Not found' });
		res.json(product);
	} catch (err) {
		res.status(500).json({ error: 'Failed to fetch product' });
	}
});

// Update product
router.put('/:id', upload.fields([
	{ name: 'image', maxCount: 1 },
	{ name: 'gallery', maxCount: 10 }
]), async (req, res) => {
	try {
		const product = await Product.findById(req.params.id);
		if (!product) return res.status(404).json({ error: 'Not found' });

		// Basic fields
		['name','category','price','description','location','stock','deliveryFee'].forEach(f => {
			if (req.body[f] !== undefined && req.body[f] !== '') {
				product[f] = f === 'price' || f === 'stock' || f === 'deliveryFee' ? Number(req.body[f]) : req.body[f];
			}
		});

		// Images
		if (req.files['image']) {
			product.image = `/uploads/products/${req.files['image'][0].filename}`;
		}
		if (req.files['gallery']) {
			product.gallery = req.files['gallery'].map(f => `/uploads/products/${f.filename}`);
		}

		await product.save();
		res.json({ message: 'Product updated', product });
	} catch (err) {
		console.error('Update error:', err);
		res.status(500).json({ error: 'Failed to update product' });
	}
});

// Delete product
router.delete('/:id', async (req, res) => {
	try {
		const product = await Product.findByIdAndDelete(req.params.id);
		if (!product) return res.status(404).json({ error: 'Not found' });
		res.json({ message: 'Product deleted' });
	} catch (err) {
		res.status(500).json({ error: 'Failed to delete product' });
	}
});

module.exports = router;
