const mongoose = require('mongoose');

// Records a single order placed by a user. Designed to capture
// - line-item snapshots (product fields + selected options like size/color)
// - per-line vendor acceptance/fulfillment status (so vendors can accept/reject/fulfill)
// - payment, shipping and totals
// - an order-level history for auditing status changes

const orderItemSchema = new mongoose.Schema({
  cartId: { type: mongoose.Schema.Types.ObjectId, ref: 'Cart' },
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor' },
  name: { type: String },
  image: { type: String },
  category: { type: String },
  price: { type: Number, default: 0 },
  deliveryFee: { type: Number, default: 0 },
  quantity: { type: Number, default: 1 },
  size: { type: String },
  color: { type: String },
  description: { type: String },
  location: { type: String },
  // Calculated per-line totals (price * quantity + deliveryFee)
  lineSubtotal: { type: Number, default: 0 },

  // Per-item vendor status: vendors can accept, reject, fulfill each line
  vendorStatus: {
    type: String,
    enum: ['Pending', 'Accepted', 'Rejected', 'Fulfilled', 'Cancelled'],
    default: 'Pending'
  },
  vendorMessage: { type: String },
  vendorRespondedAt: { type: Date }
}, { _id: true });

const orderSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  items: { type: [orderItemSchema], default: [] },

  // Totals and breakdown
  subtotal: { type: Number, default: 0 }, // sum of (price * quantity)
  deliveryTotal: { type: Number, default: 0 },
  tax: { type: Number, default: 0 },
  discount: { type: Number, default: 0 },
  grandTotal: { type: Number, default: 0 },
  currency: { type: String, default: 'PKR' },

  // Shipping / contact snapshot
  shipping: {
    contactName: { type: String },
    contactPhone: { type: String },
    addressLine1: { type: String },
    addressLine2: { type: String },
    city: { type: String },
    postalCode: { type: String },
    country: { type: String, default: 'Pakistan' }
  },

  // Payment details snapshot
  payment: {
    method: { type: String, default: 'cash_on_delivery' },
    provider: { type: String }, // e.g., 'stripe', 'razorpay', 'paypal'
    transactionId: { type: String },
    amountPaid: { type: Number, default: 0 },
    status: { type: String, enum: ['Pending', 'Paid', 'Failed', 'Refunded'], default: 'Pending' },
    paidAt: { type: Date }
  },

  // Order-level status and history
  status: { type: String, enum: ['Pending', 'Processing', 'PartiallyFulfilled', 'Fulfilled', 'Cancelled', 'Refunded'], default: 'Pending' },
  history: [{
    status: { type: String },
    note: { type: String },
    by: { type: String }, // 'system' | 'user:<id>' | 'vendor:<id>'
    at: { type: Date, default: Date.now }
  }],

  // Optionally keep a receipt or invoice URL
  receiptUrl: { type: String },
  notes: { type: String }

}, { timestamps: true });

// Helper to recompute totals before saving (basic calculation)
orderSchema.pre('save', function(next) {
  try {
    const order = this;
    let subtotal = 0;
    let deliveryTotal = 0;
    if (Array.isArray(order.items)) {
      order.items.forEach(it => {
        const p = Number(it.price || 0);
        const q = Number(it.quantity || 0);
        const d = Number(it.deliveryFee || 0);
        it.lineSubtotal = (p * q) + d;
        subtotal += p * q;
        deliveryTotal += d;
      });
    }
    order.subtotal = subtotal;
    order.deliveryTotal = deliveryTotal;
    // keep tax/discount as-is (calculated by caller) and compute grandTotal
    const tax = Number(order.tax || 0);
    const discount = Number(order.discount || 0);
    order.grandTotal = Math.max(0, subtotal + deliveryTotal + tax - discount);
    next();
  } catch (err) {
    next(err);
  }
});

module.exports = mongoose.model('ProductOrder', orderSchema);
