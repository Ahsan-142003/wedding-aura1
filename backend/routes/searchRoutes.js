const express = require('express');
const router = express.Router();

const Product = require('../models/Product');
const Service = require('../models/Service');
const Rental = require('../models/Rental');
const Category = require('../models/Category');

// Helper to build safe regex from user query
const makeRegex = (q) => {
  try {
    const cleaned = String(q || '')
      .trim()
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&') // escape regex
      .split(/\s+/)
      .join('.*');
    return new RegExp(cleaned, 'i');
  } catch (_) {
    return new RegExp(String(q || ''), 'i');
  }
};

// Unified search across products, services, rentals, and categories
// GET /api/search?q=bridal&limit=6&type=all|product|service|rental|category&mode=suggest|full
router.get('/', async (req, res) => {
  const { q = '', limit = 6, type = 'all', mode = 'suggest' } = req.query;
  // Allow single character searches too
  if (!q || String(q).trim().length < 1) {
    return res.json({ query: q, results: [] });
  }

  const rx = makeRegex(q);
  const max = Math.max(1, Math.min(50, Number(limit) || 6));

  const projections = mode === 'full'
    ? undefined
    : { name: 1, image: 1, price: 1, category: 1, location: 1 };

  try {
    const tasks = [];
    if (type === 'all' || type === 'product') {
      tasks.push(
        Product.find({ $or: [ { name: rx }, { category: rx }, { description: rx }, { location: rx } ] }, projections)
          .limit(max)
          .lean()
          .then(arr => arr.map(x => ({
            type: 'product',
            id: String(x._id),
            name: x.name,
            image: x.image,
            price: x.price,
            category: x.category,
            location: x.location
          })))
      );
    }
    if (type === 'all' || type === 'service') {
      tasks.push(
        Service.find({ $or: [ { name: rx }, { category: rx }, { description: rx }, { location: rx } ] }, projections)
          .limit(max)
          .lean()
          .then(arr => arr.map(x => ({
            type: 'service',
            id: String(x._id),
            name: x.name,
            image: x.image,
            price: x.price,
            category: x.category,
            location: x.location
          })))
      );
    }
    if (type === 'all' || type === 'rental') {
      tasks.push(
        Rental.find({ $or: [ { name: rx }, { category: rx }, { description: rx }, { location: rx } ] }, projections)
          .limit(max)
          .lean()
          .then(arr => arr.map(x => ({
            type: 'rental',
            id: String(x._id),
            name: x.name,
            image: x.image,
            price: x.price,
            category: x.category,
            location: x.location
          })))
      );
    }
    if (type === 'all' || type === 'category') {
      tasks.push(
        Category.find({ name: rx }, { name: 1, imageUrl: 1, type: 1 })
          .limit(Math.min(20, max))
          .lean()
          .then(arr => arr.map(x => ({
            type: 'category',
            id: String(x._id),
            name: x.name,
            image: x.imageUrl,
            categoryType: x.type
          })))
      );
    }

    const parts = await Promise.all(tasks);
    const results = parts.flat().slice(0, 4 * max); // cap combined size

    res.json({ query: q, results });
  } catch (err) {
    console.error('Search error:', err);
    res.status(500).json({ error: 'Search failed', details: err?.message || String(err) });
  }
});

module.exports = router;
