const mongoose = require('mongoose');

const CategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 1 },
    subtitle: { type: String, required: true, trim: true, minlength: 1 },
  type: { type: String, enum: ['product', 'service', 'rental', 'customize'], required: true },
    imageUrl: { type: String, required: true, minlength: 1 },
  },
  { timestamps: true }
);

// Prevent duplicates per type (e.g., same name allowed across product and service, but unique within a type)
CategorySchema.index({ name: 1, type: 1 }, { unique: true });

module.exports = mongoose.model('Category', CategorySchema);
