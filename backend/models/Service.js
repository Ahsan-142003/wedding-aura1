const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema({

 scheduleType: { type: String, enum: ['weekly', 'dateRange'], required: true },
  weeklySchedule: {
    monday: { available: Boolean, slots: [{ time: String, maxBookings: Number }] },
    tuesday: { available: Boolean, slots: [{ time: String, maxBookings: Number }] },
    wednesday: { available: Boolean, slots: [{ time: String, maxBookings: Number }] },
    thursday: { available: Boolean, slots: [{ time: String, maxBookings: Number }] },
    friday: { available: Boolean, slots: [{ time: String, maxBookings: Number }] },
    saturday: { available: Boolean, slots: [{ time: String, maxBookings: Number }] },
    sunday: { available: Boolean, slots: [{ time: String, maxBookings: Number }] }
  },
  dateRange: {
    startDate: String, // 'YYYY-MM-DD'
    endDate: String,  // 'YYYY-MM-DD'
    slots: [{ time: String, maxBookings: Number }]
  },

  name: String,
  category: String,
  price: Number,
  duration: String,
  description: String,
  location: String,
  image: String,
  gallery: [String],
  slots: [
    { 
      date: String, // 'YYYY-MM-DD'
      time: String,
      maxBookings: Number
    }
  ]
}, { timestamps: true });

module.exports = mongoose.model('Service', serviceSchema);