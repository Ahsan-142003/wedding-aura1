const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
  name: { type: String, required: true },
  category: { type: String, required: true },
  basePrice: { type: Number, required: true },
  description: { type: String, required: true },
  careInstructions: { type: String },
  image: { type: String, required: true },
  gallery: [{ type: String }],
  
  // Stock Management
  stockType: { type: String, enum: ['simple', 'variations'], default: 'simple' },
  
  // Colors for simple stock
  simpleColors: [{
    name: { type: String },
    code: { type: String, default: '#000000' },
    stock: { type: Number, default: 0 },
    price: { type: Number }
  }],
  
  // Variations (for size-color combinations)
  variations: [{
    size: { type: String },
    colors: [{
      name: { type: String },
      code: { type: String, default: '#000000' },
      stock: { type: Number, default: 0 },
      price: { type: Number }
    }]
  }],
  
  materials: [String],
  stitchingType: {
    type: String,
    enum: ['Stitched', 'Unstitched', 'Semi-Stitched', 'Not Applicable'],
    default: 'Not Applicable'
  },
  brand: String,
  isAvailable: { type: Boolean, default: true },
  
}, { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } });

productSchema.virtual('productType')
  .get(function() {
    return this.stitchingType;
  })
  .set(function(value) {
    this.stitchingType = value;
  });

module.exports = mongoose.model('Product', productSchema);