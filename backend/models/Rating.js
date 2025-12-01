const mongoose = require('mongoose');

const { Schema } = mongoose;

const VendorReplySchema = new Schema({
  text: { type: String },
  repliedAt: { type: Date }
}, { _id: false });

const RatingSchema = new Schema({
  itemId: { type: Schema.Types.ObjectId, required: true, index: true },
  itemType: { type: String, required: true, enum: ['product', 'customize', 'rental', 'service'], index: true },
  orderId: { type: Schema.Types.ObjectId, index: true }, // Track which order this rating belongs to
  vendorId: { type: Schema.Types.ObjectId, ref: 'Vendor', index: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  stars: { type: Number, required: true, min: 1, max: 5 },
  review: { type: String },
  images: [{ type: String }], // store URLs to uploaded images
  vendorReply: VendorReplySchema,
}, { timestamps: true });

// Ensure a user can have only one rating per order+item combination
// For products/customizations: orderId is required, so ratings are unique per order
// For rentals/services: orderId may be null, so they use the old behavior (one rating per item)
RatingSchema.index({ orderId: 1, itemId: 1, userId: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model('Rating', RatingSchema);
