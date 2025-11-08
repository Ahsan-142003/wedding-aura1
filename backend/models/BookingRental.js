const mongoose = require('mongoose');

const bookingRentalSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  rentalId: { type: mongoose.Schema.Types.ObjectId, ref: 'Rental' },
  rentalName: { type: String },
  rentalCategory: { type: String },
  customerName: { type: String, required: true },
  customerEmail: { type: String },
  customerPhone: { type: String },
  cnic: { type: String },
  startDate: { type: String, required: true },
  endDate: { type: String, required: true },
  quantity: { type: Number, default: 1 },
  status: { type: String, enum: ['Pending', 'Advance Requested', 'Cancelled', 'Confirmed'], default: 'Pending' },
  price: { type: Number },
  // Customer-uploaded payment proof image (relative URL under /uploads)
  paymentProofImage: { type: String, default: null },
  paymentProofUploadedAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('BookingRental', bookingRentalSchema);
