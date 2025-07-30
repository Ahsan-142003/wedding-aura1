const mongoose = require('mongoose');

// models/Booking.js
const bookingSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  serviceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Service' },
  date: String,
  timeSlot: String,
  status: {
    type: String,
    enum: ['Booked', 'Cancelled', 'Done'],
    default: 'Booked'
  }
});

module.exports = mongoose.model('Booking', bookingSchema);
