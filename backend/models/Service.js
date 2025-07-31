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
  startDate: { type: String, required: true },
  endDate: { type: String, required: true },
  commonDays: {
    mon: Boolean,
    tue: Boolean,
    wed: Boolean,
    thu: Boolean,
    fri: Boolean,
    sat: Boolean,
    sun: Boolean
  },
  commonSlots: [{
    time: String,
    maxBookings: Number
  }],
  customDaySlots: {
    mon: [{
      time: String,
      maxBookings: Number
    }],
  
    tue: [{
      time: String,
      maxBookings: Number
    }],
    wed: [{
      time: String,
      maxBookings: Number
    }],
    thu: [{
      time: String,
      maxBookings: Number
    }],
    fri: [{
      time: String,
      maxBookings: Number
    }],
    sat: [{
      time: String,
      maxBookings: Number
    }],
    sun: [{
      time: String,
      maxBookings: Number
    }]
  }
}, { timestamps: true });

module.exports = mongoose.model('Service', serviceSchema);