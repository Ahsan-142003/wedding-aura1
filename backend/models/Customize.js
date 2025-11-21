const mongoose = require('mongoose');

const CustomizationOptionSchema = new mongoose.Schema({
  type: { type: String, enum: ['text', 'number', 'date', 'file', 'image'], default: 'text' },
  label: { type: String, trim: true },
  placeholder: { type: String, trim: true },
  required: { type: Boolean, default: false },
  maxLength: { type: Number }
}, { _id: false });

const CustomizeSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  category: { type: String, required: true, trim: true },
  // Some places use `price`, others `basePrice` in the frontend — store both optionally
  price: { type: Number, min: 0 },
  basePrice: { type: Number, min: 0 },

  description: { type: String, trim: true },
  measurements: { type: String, trim: true },
  gender: { type: String, enum: ['Both', 'Female', 'Male'], default: 'Both' },
  location: { type: String, trim: true },

  // Images stored as paths/URLs
  image: { type: String },
  imageName: { type: String },
  gallery: { type: [String], default: [] },

  stock: { type: Number, default: 0, min: 0 },
  deliveryFee: { type: Number, default: 0, min: 0 },

  // Customization specific
  customizationOptions: { type: [CustomizationOptionSchema], default: [] },
  availableColors: { type: [String], default: [] },
  availableSizes: { type: [String], default: [] },
  customSize: { type: String, trim: true },
  productionTime: { type: Number, default: 7, min: 0 },
  minOrderQuantity: { type: Number, default: 1, min: 1 },
  customizationInstructions: { type: String, trim: true },

  // Reference to vendor/user who created this customization
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },

  // Soft-delete / status fields
  isActive: { type: Boolean, default: true },
  // Sale fields for vendor-managed discounts
  isOnSale: { type: Boolean, default: false },
  salePercentage: { type: Number, default: 0, min: 0, max: 100 },

}, { timestamps: true });

// Index commonly queried fields
CustomizeSchema.index({ vendorId: 1, category: 1 });

module.exports = mongoose.model('Customize', CustomizeSchema);
