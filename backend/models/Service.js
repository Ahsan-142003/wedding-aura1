const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema({
  name: { type: String, required: true },
  category: { type: String, required: true },
  price: { type: Number, required: true },
  duration: { type: String, required: true },
  description: { type: String, required: true },
  location: { type: String, required: true },
  image: { type: String, required: true },
  gallery: [{ type: String }],
  startDate: String, // 'YYYY-MM-DD'
  endDate: String,   // 'YYYY-MM-DD'
  weeklyTimeSlots: {
    mon: { start: String, end: String },
    tue: { start: String, end: String },
    wed: { start: String, end: String },
    thu: { start: String, end: String },
    fri: { start: String, end: String },
    sat: { start: String, end: String },
    sun: { start: String, end: String }
  },
  slots: [
    { 
      date: String, // 'YYYY-MM-DD'
      time: String,
      maxBookings: Number
    }
  ],
}, { timestamps: true });

module.exports = mongoose.model('Service', serviceSchema);