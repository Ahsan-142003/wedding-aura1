const mongoose = require('mongoose');

const LEGACY_PRODUCTION_FIELD = 'stitchingType';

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
  productionType: {
    type: String,
    enum: ['Stitched', 'Unstitched', 'Semi-Stitched', 'Not Applicable'],
    default: 'Not Applicable'
  },
  brand: String,
  isAvailable: { type: Boolean, default: true },
  location: { type: String, default: 'Wah Cantt' },
  rating: { type: Number, default: 4.5, min: 0, max: 5 },
  ratedBy: { type: Number, default: 120 },
  // Sale fields (for vendor-managed discounts)
  isOnSale: { type: Boolean, default: false },
  salePercentage: { type: Number, default: 0, min: 0, max: 100 },
  
}, { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } });

productSchema.virtual('productType')
  .get(function() {
    return this.productionType;
  })
  .set(function(value) {
    this.productionType = value;
  });

productSchema.virtual('price')
  .get(function() {
    return this.basePrice;
  });

function backfillAndStripLegacy(target) {
  if (!target) return;
  if (!target.productionType && target[LEGACY_PRODUCTION_FIELD]) {
    target.productionType = target[LEGACY_PRODUCTION_FIELD];
  }
  if (Object.prototype.hasOwnProperty.call(target, LEGACY_PRODUCTION_FIELD)) {
    delete target[LEGACY_PRODUCTION_FIELD];
  }
}

productSchema.post('init', backfillAndStripLegacy);
productSchema.post('find', docs => Array.isArray(docs) && docs.forEach(backfillAndStripLegacy));
productSchema.post('findOne', backfillAndStripLegacy);

productSchema.pre('save', function(next) {
  backfillAndStripLegacy(this);
  next();
});

const baseToJSON = productSchema.get('toJSON') || {};
productSchema.set('toJSON', {
  ...baseToJSON,
  virtuals: true,
  transform(doc, ret) {
    backfillAndStripLegacy(ret);
    if (typeof baseToJSON.transform === 'function') {
      return baseToJSON.transform(doc, ret);
    }
    return ret;
  }
});

const baseToObject = productSchema.get('toObject') || {};
productSchema.set('toObject', {
  ...baseToObject,
  virtuals: true,
  transform(doc, ret) {
    backfillAndStripLegacy(ret);
    if (typeof baseToObject.transform === 'function') {
      return baseToObject.transform(doc, ret);
    }
    return ret;
  }
});

module.exports = mongoose.model('Product', productSchema);