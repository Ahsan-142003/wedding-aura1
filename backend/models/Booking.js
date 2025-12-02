const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  serviceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Service' },
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor' },
  customerName: { type: String, required: true },
  customerEmail: { type: String, required: true },
  customerPhone: { type: String, required: true },
  date: { type: String, required: true },
  timeSlot: { type: String, required: true },
  status: {
    type: String,
    enum: ['Pending', 'Confirmed', 'Cancelled', 'Completed'],
    default: 'Pending'
  },
  price: { type: Number, required: true },
  serviceName: { type: String, required: true },
  serviceCategory: { type: String },
  // Snapshot sale info at time of booking
  isOnSale: { type: Boolean, default: false },
  salePercentage: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});




module.exports = mongoose.model('Booking', bookingSchema);