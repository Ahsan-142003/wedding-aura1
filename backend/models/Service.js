const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema({
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
  name: { type: String, required: true },
  category: { type: String, required: true },
  price: { type: Number, required: true },
  duration: { type: String, required: true },
  description: { type: String, required: true },
  location: { type: String, required: true },
  image: { type: String, required: true },
  gallery: [{ type: String }],
  isOnSale: { type: Boolean, default: false },
  salePercentage: { type: Number, default: 0 },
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
    time: String
  }],
  customDaySlots: {
    mon: [{
      time: String
    }],
    tue: [{
      time: String
    }],
    wed: [{
      time: String
    }],
    thu: [{
      time: String
    }],
    fri: [{
      time: String
    }],
    sat: [{
      time: String
    }],
    sun: [{
      time: String
    }]
  }
}, { timestamps: true });

module.exports = mongoose.model('Service', serviceSchema);