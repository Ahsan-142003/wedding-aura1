const mongoose = require('mongoose');

const { Schema } = mongoose;

const VendorReplySchema = new Schema({
  text: { type: String },
  repliedAt: { type: Date }
}, { _id: false });

const RatingSchema = new Schema({
  itemId: { type: Schema.Types.ObjectId, required: true, index: true },
  itemType: { type: String, required: true, enum: ['product', 'customize', 'rental', 'service'], index: true },
  vendorId: { type: Schema.Types.ObjectId, ref: 'Vendor', index: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  stars: { type: Number, required: true, min: 1, max: 5 },
  title: { type: String },
  comment: { type: String },
  images: [{ type: String }], // store URLs to uploaded images
  vendorReply: VendorReplySchema,
}, { timestamps: true });

// optional: ensure a user can have only one rating per item (enforce at application level)
RatingSchema.index({ itemId: 1, itemType: 1, userId: 1 }, { unique: false });

module.exports = mongoose.model('Rating', RatingSchema);
