const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  name: { type: String, required: true },
  image: { type: String },
  category: { type: String },
  price: { type: Number, required: true }, // snapshot price
  quantity: { type: Number, required: true, default: 1 }
}, { _id: false });

const orderHistorySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  items: { type: [orderItemSchema], default: [] },
  totalAmount: { type: Number, required: true },
  status: {
    type: String,
    enum: ['Placed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'],
    default: 'Placed'
  },
  paymentStatus: { type: String, enum: ['Pending', 'Paid', 'Refunded'], default: 'Pending' },
  paymentMethod: { type: String, enum: ['CashOnDelivery', 'Card', 'Wallet'], default: 'CashOnDelivery' },
  notes: { type: String },
  createdAt: { type: Date, default: Date.now }
});

orderHistorySchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('OrderHistory', orderHistorySchema);
