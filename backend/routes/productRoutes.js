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
// Helper to find duplicate values in array (case-insensitive for strings)
function findDuplicates(values) {
    const seen = new Map();
    const dupes = new Set();
    values.forEach(v => {
        const key = typeof v === 'string' ? v.toLowerCase() : v;
        if (seen.has(key)) dupes.add(v);
        else seen.set(key, true);
    });
    return Array.from(dupes);
}

// Validate stock uniqueness rules
function validateStockUniqueness({ stockType, simpleColors, variations }) {
    // Rule 1: In simple stock, no duplicate color code
    if (stockType === 'simple') {
        const codes = simpleColors.map(c => c.code).filter(Boolean);
        const dupCodes = findDuplicates(codes);
        if (dupCodes.length) {
            return `Duplicate color codes in simple stock: ${dupCodes.join(', ')}`;
        }
    }
    // Rule 2: In variations, sizes unique
    if (stockType === 'variations') {
        const sizes = variations.map(v => v.size).filter(Boolean);
        const dupSizes = findDuplicates(sizes);
        if (dupSizes.length) {
            return `Duplicate variation sizes: ${dupSizes.join(', ')}`;
        }
        // Rule 3: Within each variation, color codes unique
        for (const v of variations) {
            const codes = (v.colors || []).map(c => c.code).filter(Boolean);
            const dupCodes = findDuplicates(codes);
            if (dupCodes.length) {
                return `Duplicate color codes in size "${v.size}": ${dupCodes.join(', ')}`;
            }
        }
    }
    return null; // no error
}

const toNonNegativeNumber = (value, fallback = 0) => {
	const parsed = Number(value);
	return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
};

const parseBasePrice = (value) => toNonNegativeNumber(value, 0);

const sanitizeColorEntry = (color = {}, fallbackPrice = 0) => {
	const normalizedFallback = Number.isFinite(fallbackPrice) ? fallbackPrice : 0;
	return {
		...color,
		name: typeof color.name === 'string' ? color.name.trim() : '',
		code: typeof color.code === 'string' && color.code.trim() ? color.code.trim() : '#000000',
		stock: toNonNegativeNumber(color.stock, 0),
		price: toNonNegativeNumber(color.price, normalizedFallback)
	};
};

const sanitizeSimpleColors = (colors = [], fallbackPrice = 0) =>
	colors
		.filter(c => c && typeof c.name === 'string' && c.name.trim() !== '')
		.map(color => sanitizeColorEntry(color, fallbackPrice));

const sanitizeVariations = (variations = [], fallbackPrice = 0) =>
	variations
		.filter(v => v && typeof v.size === 'string' && v.size.trim() !== '')
		.map(variation => ({
			...variation,
			size: variation.size.trim(),
			colors: (variation.colors || [])
				.filter(c => c && typeof c.name === 'string' && c.name.trim() !== '')
				.map(color => sanitizeColorEntry(color, fallbackPrice))
		}))
		.filter(variation => variation.colors.length > 0);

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

			// Parse JSON fields
			const simpleColors = req.body.simpleColors ? JSON.parse(req.body.simpleColors) : [];
			const variations = req.body.variations ? JSON.parse(req.body.variations) : [];
			const materials = req.body.materials ? JSON.parse(req.body.materials) : [];

			const stockType = req.body.stockType || 'simple';
			const basePrice = parseBasePrice(req.body.basePrice);
			const incomingProductionType = req.body.productionType || req.body.productType  || 'Not Applicable';
			const sanitizedSimpleColors = sanitizeSimpleColors(simpleColors, basePrice);
			const sanitizedVariations = sanitizeVariations(variations, basePrice);

			// Run uniqueness validation
			const uniquenessError = validateStockUniqueness({
				stockType,
				simpleColors: sanitizedSimpleColors,
				variations: sanitizedVariations
			});
			if (uniquenessError) {
				return res.status(400).json({ error: uniquenessError });
			}

			// Build product data based on stock type
			const productData = {
				vendorId: req.body.vendorId,
				name: req.body.name,
				category: req.body.category,
				basePrice,
				description: req.body.description,
				careInstructions: req.body.careInstructions || '',
				image: coverImageUrl,
				gallery: galleryUrls,
				stockType: stockType,
				materials: materials,
				productionType: incomingProductionType,
				brand: req.body.brand || '',
				location: req.body.location || 'Wah Cantt' // frontend now sends vendor city
			};

			// Only include relevant stock fields based on stockType
			if (stockType === 'simple') {
				productData.simpleColors = sanitizedSimpleColors;
				productData.variations = []; // Explicitly set empty array
			} else {
				// Filter variations: keep only those with valid size AND filter out empty color names
				productData.variations = sanitizedVariations;
				productData.simpleColors = []; // Explicitly set empty array
			}

			const newProduct = new Product(productData);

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

				// Parse JSON fields
				const simpleColors = req.body.simpleColors ? JSON.parse(req.body.simpleColors) : [];
				const variations = req.body.variations ? JSON.parse(req.body.variations) : [];
				const materials = req.body.materials ? JSON.parse(req.body.materials) : [];
				// tags removed from schema; ignore any incoming legacy field

				const stockType = req.body.stockType || 'simple';
				const basePrice = parseBasePrice(req.body.basePrice);
				const incomingProductionType = req.body.productionType || req.body.productType  || 'Not Applicable';
				const sanitizedSimpleColors = sanitizeSimpleColors(simpleColors, basePrice);
				const sanitizedVariations = sanitizeVariations(variations, basePrice);

				// Run uniqueness validation BEFORE building data
				const uniquenessError = validateStockUniqueness({
					stockType,
					simpleColors: sanitizedSimpleColors,
					variations: sanitizedVariations
				});
				if (uniquenessError) {
					return res.status(400).json({ error: uniquenessError });
				}

				// Build product data based on stock type
				const productData = {
					vendorId: req.body.vendorId,
					name: req.body.name,
					category: req.body.category,
					basePrice,
					description: req.body.description,
					careInstructions: req.body.careInstructions || '',
					image: coverImageUrl,
					gallery: galleryUrls,
					stockType: stockType,
					materials: materials,
					productionType: incomingProductionType,
					brand: req.body.brand || ''
				};

				// Only include relevant stock fields based on stockType
				if (stockType === 'simple') {
					productData.simpleColors = sanitizedSimpleColors;
					productData.variations = []; // Explicitly set empty array
				} else {
					productData.variations = sanitizedVariations;
					productData.simpleColors = []; // Explicitly set empty array
				}

				const newProduct = new Product(productData);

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
			 const product = await Product.findById(req.params.id).lean();
			 if (!product) return res.status(404).json({ message: 'Product not found' });
			 // Always include sale info for frontend
			 res.json({
				 ...product,
				 isOnSale: product.isOnSale || false,
				 salePercentage: product.salePercentage || 0,
				 price: product.basePrice // ensure price field is present for frontend
			 });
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
		if (Object.prototype.hasOwnProperty.call(req.body, 'basePrice')) {
			product.basePrice = parseBasePrice(req.body.basePrice);
		} else if (!Number.isFinite(product.basePrice)) {
			product.basePrice = 0;
		}
		product.description = req.body.description || product.description;
		product.careInstructions = req.body.careInstructions !== undefined ? req.body.careInstructions : product.careInstructions;
		product.brand = req.body.brand !== undefined ? req.body.brand : product.brand;
		const incomingProductionType = req.body.productionType || req.body.productType ;
		if (incomingProductionType) {
			product.productionType = incomingProductionType;
		}

		// Stock management
		if (req.body.stockType) {
			product.stockType = req.body.stockType;
			
			// Clear opposite stock type fields to avoid validation errors
			if (req.body.stockType === 'simple') {
				product.variations = []; // Clear variations when switching to simple
			} else {
				product.simpleColors = []; // Clear simpleColors when switching to variations
			}
		}
		
		// Parse JSON fields if provided
		if (req.body.simpleColors) {
			try {
				product.simpleColors = JSON.parse(req.body.simpleColors);
				if (product.stockType === 'simple') product.variations = [];
			} catch (e) {
				console.warn('Failed to parse simpleColors:', e.message);
			}
		}
		if (req.body.variations) {
			try {
				product.variations = JSON.parse(req.body.variations);
				if (product.stockType === 'variations') {
					product.simpleColors = [];
				}
			} catch (e) {
				console.warn('Failed to parse variations:', e.message);
			}
		}
		if (req.body.materials) {
			try {
				product.materials = JSON.parse(req.body.materials);
			} catch (e) {
				console.warn('Failed to parse materials:', e.message);
			}
		}

		const basePriceForStock = Number.isFinite(product.basePrice) ? product.basePrice : 0;
		const sanitizedSimple = sanitizeSimpleColors(product.simpleColors || [], basePriceForStock);
		const sanitizedVariations = sanitizeVariations(product.variations || [], basePriceForStock);
		if (product.stockType === 'simple') {
			product.simpleColors = sanitizedSimple;
			product.variations = [];
		} else {
			product.variations = sanitizedVariations;
			product.simpleColors = [];
		}

		// Uniqueness validation after parsing & sanitizing
		const uniquenessError = validateStockUniqueness({
			stockType: product.stockType,
			simpleColors: product.simpleColors || [],
			variations: product.variations || []
		});
		if (uniquenessError) {
			return res.status(400).json({ error: uniquenessError });
		}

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
			 // Always include sale info for frontend
			 const products = await Product.find({ category }).lean();
			 const productsWithSale = products.map(p => ({
				 ...p,
				 isOnSale: p.isOnSale || false,
				 salePercentage: p.salePercentage || 0,
				 price: p.basePrice // ensure price field is present for frontend
			 }));
			 res.json(productsWithSale);
	} catch (err) {
		console.error('Error fetching products by category:', err);
		res.status(500).json({ message: 'Server error', error: err.message });
	}
});

// Apply sale to product
router.put('/sale/:id', async (req, res) => {
	try {
		const { salePercentage, isOnSale } = req.body;
		if (salePercentage < 0 || salePercentage > 100) {
			return res.status(400).json({ message: 'Sale percentage must be between 0 and 100' });
		}

		const product = await Product.findById(req.params.id);
		if (!product) return res.status(404).json({ message: 'Product not found' });

		product.salePercentage = Number(salePercentage);
		product.isOnSale = isOnSale !== undefined ? isOnSale : salePercentage > 0;

		await product.save();
		res.json({ message: 'Sale applied successfully', product });
	} catch (error) {
		console.error('Error applying sale to product:', error);
		res.status(500).json({ message: 'Server error', error: error.message });
	}
});

// Remove sale from product
router.put('/remove-sale/:id', async (req, res) => {
	try {
		const product = await Product.findById(req.params.id);
		if (!product) return res.status(404).json({ message: 'Product not found' });

		product.salePercentage = 0;
		product.isOnSale = false;

		await product.save();
		res.json({ message: 'Sale removed successfully', product });
	} catch (error) {
		console.error('Error removing sale from product:', error);
		res.status(500).json({ message: 'Server error', error: error.message });
	}
});

module.exports = router;
