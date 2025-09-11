const mongoose = require('mongoose');

const CategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    subtitle: { type: String, default: '' },
    type: { type: String, enum: ['product', 'service'], required: true },
    imageUrl: { type: String, default: '' },
  },
  { timestamps: true }
);

// Prevent duplicates per type (e.g., same name allowed across product and service, but unique within a type)
CategorySchema.index({ name: 1, type: 1 }, { unique: true });

module.exports = mongoose.model('Category', CategorySchema);
