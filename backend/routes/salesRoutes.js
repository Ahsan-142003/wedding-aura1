const express = require('express');
const router = express.Router();

// Import models
const Product = require('../models/Product');
const Rental = require('../models/Rental');
const Customize = require('../models/Customize');
const Service = require('../models/Service');

// Helper function to apply sale price
const applySalePrice = (item) => {
  if (item.isOnSale && item.salePercentage > 0) {
    return {
      ...item.toObject(), // Convert mongoose document to plain object
      originalPrice: item.price || item.basePrice,
      price: (item.price || item.basePrice) - ((item.price || item.basePrice) * item.salePercentage / 100)
    };
  }
  return item.toObject();
};

// GET all sales data
router.get('/', async (req, res) => {
  try {
    // Fetch Products on sale
    const products = await Product.find({ isOnSale: true });
    const salesProducts = products.map(applySalePrice);

    // Fetch Rentals on sale
    const rentals = await Rental.find({ isOnSale: true });
    const salesRentals = rentals.map(applySalePrice);

    // Fetch Customize options on sale
    const customizeOptions = await Customize.find({ isOnSale: true });
    const salesCustomizeOptions = customizeOptions.map(applySalePrice);

    // Fetch Services on sale
    const services = await Service.find({ isOnSale: true });
    const salesServices = services.map(applySalePrice);

    res.json({
      parlorAppointments: salesServices, // Assuming services are parlor appointments
      rentalProducts: salesRentals,
      customizeProducts: salesCustomizeOptions,
      weddingProducts: salesProducts, // Assuming products are wedding products
    });

  } catch (error) {
    console.error('Error fetching sales data:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
