const mongoose = require('mongoose');

// Records a single order placed by a user. Designed to capture
// - line-item snapshots (product fields + selected options like size/color)
// - per-line vendor acceptance/fulfillment status (so vendors can accept/reject/fulfill)
// - payment, shipping and totals
// - an order-level history for auditing status changes


const orderItemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
  name: { type: String, required: true },
  image: { type: String },
  price: { type: Number, required: true },
  quantity: { type: Number, required: true, default: 1 },
  size: { type: String },
  color: { type: String },
  deliveryFee: { type: Number, default: 0 },
  description: { type: String },
  location: { type: String },
  lineTotal: { type: Number, default: 0 }, // price * quantity + deliveryFee
  isOnSale: { type: Boolean, default: false },
  salePercentage: { type: Number, default: 0 },
  basePrice: { type: Number, default: 0 },
  vendorStatus: {
    type: String,
    enum: ['Pending', 'Accepted', 'Rejected', 'Cancelled'],
    default: 'Pending'
  },
  vendorMessage: { type: String },
  vendorRespondedAt: { type: Date },
  isDelivered: { type: Boolean, default: false }
}, { _id: true });


const orderSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  items: { type: [orderItemSchema], default: [] },
  totalPrice: { type: Number, default: 0 }, // sum of all item lineTotals
  status: { type: String, enum: ['Pending', 'Confirmed', 'Accepted', 'Rejected'], default: 'Pending' },
  notes: { type: String },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, { timestamps: true });



module.exports = mongoose.model('ProductOrder', orderSchema);
