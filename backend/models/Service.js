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
  scheduleType: { type: String, enum: ['weekly', 'dateRange'], required: true },
  weeklySchedule: {
    days: [{
      day: { type: String, enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] },
      available: Boolean,
      slots: [{
        time: String,
        maxBookings: Number
      }]
    }],
    commonSlots: [{
      time: String,
      maxBookings: Number
    }]
  },
  dateRange: {
    startDate: String, // 'YYYY-MM-DD'
    endDate: String,  // 'YYYY-MM-DD'
    days: [{
      day: { type: String, enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] },
      available: Boolean,
      slots: [{
        time: String,
        maxBookings: Number
      }]
    }],
    commonSlots: [{
      time: String,
      maxBookings: Number
    }]
  }
}, { timestamps: true });

module.exports = mongoose.model('Service', serviceSchema);