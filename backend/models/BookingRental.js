const mongoose = require('mongoose');

const bookingRentalSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  rentalId: { type: mongoose.Schema.Types.ObjectId, ref: 'Rental' },
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor' },
  rentalName: { type: String },
  rentalCategory: { type: String },
  customerName: { type: String, required: true },
  customerEmail: { type: String },
  customerPhone: { type: String },
  cnic: { type: String },
  startDate: { type: String, required: true },
  duration: { type: Number, required: true },
  endDate: { type: String },
  quantity: { type: Number, default: 1 },
  color: {
    name: { type: String },
    code: { type: String }
  },
  // Note: support both legacy 'Advance Requested' and new 'Advance Payment Requested'
  status: { type: String, enum: ['Pending', 'Advance Requested', 'Advance Payment Requested', 'Cancelled', 'Confirmed', 'Returned', 'Completed'], default: 'Pending' },
  isReturned: { type: Boolean, default: false },
  price: { type: Number },
  // Snapshot sale info at time of booking so history shows correct sale price/badge
  isOnSale: { type: Boolean, default: false },
  salePercentage: { type: Number, default: 0 },
  // Customer-uploaded payment proof image (relative URL under /uploads)
  paymentProofImage: { type: String, default: null },
  paymentProofUploadedAt: { type: Date, default: null },
  advanceRequestedAt: { type: Date, default: null }, // When vendor requested advance
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('BookingRental', bookingRentalSchema);
