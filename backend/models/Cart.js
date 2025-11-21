const mongoose = require('mongoose');

// Flat cart schema similar to Booking.js style
// Represents a single cart line for a user; product fields mirror Product.js names
const cartSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  name: { type: String, required: true },        // from Product.name
  image: { type: String, required: true },       // from Product.image
  category: { type: String },                    // from Product.category
  price: { type: Number, required: true },       // from Product.price
  isOnSale: { type: Boolean, default: false },   // from Product.isOnSale
  salePercentage: { type: Number, default: 0 },  // from Product.salePercentage
  basePrice: { type: Number, default: 0 },       // from Product.basePrice
  deliveryFee: { type: Number, default: 0 },     // from Product.deliveryFee
  // optional snapshots if needed later
  description: { type: String },                 // from Product.description
  location: { type: String },                    // from Product.location
  // Optional selected options captured at add-to-cart time
  size: { type: String },                        // selected size (if product has sizes)
  color: { type: String },                       // selected color name or code (if applicable)
  quantity: { type: Number, required: true, default: 1 },
  status: {
    type: String,
    enum: ['Active', 'Ordered', 'Removed'],
    default: 'Active'
  },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Cart', cartSchema);
