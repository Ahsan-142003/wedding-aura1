const mongoose = require('mongoose');

// CustomizeCart schema - stores customization items added to cart
// Similar to Cart.js but for customization products
const customizeCartSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  customizeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customize', required: true },
  
  // Snapshot of customize product details at time of adding to cart
  name: { type: String, required: true },
  image: { type: String, required: true },
  category: { type: String },
  price: { type: Number, required: true },
  basePrice: { type: Number },
  deliveryFee: { type: Number, default: 0 },
  description: { type: String },
  location: { type: String },
  
  // Customization specific fields
  selectedColor: { type: String },
  selectedSize: { type: String },
  customMeasurements: { type: String },
  customizationDetails: { type: String }, // User's customization instructions
  productionTime: { type: Number, default: 7 },
  // Sale info
  isOnSale: { type: Boolean, default: false },
  salePercentage: { type: Number, default: 0 },
  
  // Quantity and pricing
  quantity: { type: Number, required: true, default: 1, min: 1 },
  totalPrice: { type: Number }, // price * quantity
  
  // Status tracking
  status: {
    type: String,
    enum: ['Active', 'Ordered', 'Removed'],
    default: 'Active'
  },
  
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Update updatedAt on save
customizeCartSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Calculate total price before saving
customizeCartSchema.pre('save', function(next) {
  if (this.price && this.quantity) {
    this.totalPrice = this.price * this.quantity;
  }
  next();
});

module.exports = mongoose.model('CustomizeCart', customizeCartSchema);
