const mongoose = require('mongoose');

// Wishlist schema that can reference either a Product or a Service using refPath
const wishlistSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

  // Generic reference to Product, Service, Rental, or Customize
  itemId: { type: mongoose.Schema.Types.ObjectId, refPath: 'itemType', required: true },
  itemType: { type: String, required: true, enum: ['Product', 'Service', 'Rental', 'Customization'] },

  // Snapshot fields copied from the referenced item at the time of adding to wishlist
  name: { type: String, required: true },
  image: { type: String },
  category: { type: String },
  price: { type: Number, default: 0 },
  deliveryFee: { type: Number, default: 0 },
  description: { type: String },
  location: { type: String },

  // Optional vendor reference (useful for services/products)
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor' },

  // Status to mark if item was removed from wishlist or still saved
  status: {
    type: String,
    enum: ['Saved', 'Removed'],
    default: 'Saved'
  },


  createdAt: { type: Date, default: Date.now }
});

// Index to quickly lookup a user's wishlist entries and prevent duplicates
wishlistSchema.index({ userId: 1, itemId: 1, itemType: 1 }, { unique: false });

module.exports = mongoose.model('Whishlist', wishlistSchema);
