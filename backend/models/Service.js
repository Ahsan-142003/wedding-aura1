const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema({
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