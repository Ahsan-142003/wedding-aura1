const mongoose = require('mongoose');

const CustomizeOrderSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
  customizeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customize' }, // Reference to original customize item
  details: {
    title: String,
    description: String,
    quantity: { type: Number, default: 1 },
    price: { type: Number, required: true },
    image: { type: String, default: '' }, // image path for customization
    options: Object // for any extra customization fields
  },
  status: {
    type: String,
    enum: ['Pending', 'Accepted', 'Rejected', 'Fulfilled','Delivered'],
    default: 'Pending'
  },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('CustomizeOrder', CustomizeOrderSchema);
