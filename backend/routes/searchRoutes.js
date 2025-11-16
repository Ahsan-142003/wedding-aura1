const express = require('express');
const router = express.Router();

const Product = require('../models/Product');
const Service = require('../models/Service');
const Rental = require('../models/Rental');
const Customize = require('../models/Customize');
const Category = require('../models/Category');

// Helper to build safe regex from user query (substring match)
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

// Helper for prefix-only regex (anchor at start)
const makePrefixRegex = (q) => {
  try {
    const cleaned = String(q || '')
      .trim()
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (!cleaned) return null;
    return new RegExp('^' + cleaned, 'i');
  } catch (_) {
    const s = String(q || '').trim();
    if (!s) return null;
    return new RegExp('^' + s, 'i');
  }
};

// Unified search across products, services, rentals, customizations, and categories
// GET /api/search?q=bridal&limit=6&type=all|product|service|rental|customize|category&mode=suggest|full
router.get('/', async (req, res) => {
  const { q = '', limit = 6, type = 'all', mode = 'suggest' } = req.query;
  // Allow single character searches too
  if (!q || String(q).trim().length < 1) {
    return res.json({ query: q, results: [] });
  }

  const rx = makeRegex(q);
  const rxPrefix = makePrefixRegex(q);
  const max = Math.max(1, Math.min(50, Number(limit) || 6));

  const projections = mode === 'full'
    ? undefined
    : { name: 1, image: 1, price: 1, category: 1, location: 1 };

  try {
    const tasks = [];
    if (type === 'all' || type === 'product') {
      const queryExpr = mode === 'suggest'
        ? { $or: [ { name: rxPrefix }, { category: rxPrefix } ] }
        : { $or: [ { name: rx }, { category: rx }, { description: rx }, { location: rx } ] };
      tasks.push(
        Product.find(queryExpr, projections)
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
      const queryExpr = mode === 'suggest'
        ? { $or: [ { name: rxPrefix }, { category: rxPrefix } ] }
        : { $or: [ { name: rx }, { category: rx }, { description: rx }, { location: rx } ] };
      tasks.push(
        Service.find(queryExpr, projections)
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
      const queryExpr = mode === 'suggest'
        ? { $or: [ { name: rxPrefix }, { category: rxPrefix } ] }
        : { $or: [ { name: rx }, { category: rx }, { description: rx }, { location: rx } ] };
      tasks.push(
        Rental.find(queryExpr, projections)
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
    if (type === 'all' || type === 'customize') {
      const queryExpr = mode === 'suggest'
        ? { $or: [ { name: rxPrefix }, { category: rxPrefix } ] }
        : { $or: [ { name: rx }, { category: rx }, { description: rx }, { location: rx } ] };
      tasks.push(
        Customize.find(queryExpr, projections)
          .limit(max)
          .lean()
          .then(arr => arr.map(x => ({
            type: 'customize',
            id: String(x._id),
            name: x.name,
            image: x.image,
            price: x.price || x.basePrice,
            basePrice: x.basePrice,
            category: x.category,
            location: x.location
          })))
      );
    }
    if (type === 'all' || type === 'category') {
      const qExpr = mode === 'suggest' ? { name: rxPrefix } : { name: rx };
      tasks.push(
        Category.find(qExpr, { name: 1, imageUrl: 1, type: 1 })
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
