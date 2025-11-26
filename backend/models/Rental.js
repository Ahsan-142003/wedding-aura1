const mongoose = require('mongoose');

const rentalSchema = new mongoose.Schema({
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
  name: { type: String, required: true },
  category: { type: String, required: true },
  price: { type: Number, required: true }, // Price per day
  maxRentalDuration: {
    type: Number,
    min: 1,
    default: null // null or undefined means no limit
  },
  description: { type: String, required: true },
  measurements: { type: String },
  targetGender: { type: String, enum: ['Male', 'Female', 'Both'], default: 'Both' },
  location: { type: String, required: true },
  image: { type: String, required: true },
  gallery: [{ type: String }],
  stock: { type: Number, required: true, default: 0 },
  colors: [{
    name: { type: String, required: true },
    code: { type: String, required: true }
  }],
  // Sale fields
  isOnSale: { type: Boolean, default: false },
  salePercentage: { type: Number, default: 0, min: 0, max: 100 },
  // deliveryFee removed
  // Additional rental-specific fields can be added later (deposit, availability windows, etc.)
}, { timestamps: true });

module.exports = mongoose.model('Rental', rentalSchema);
