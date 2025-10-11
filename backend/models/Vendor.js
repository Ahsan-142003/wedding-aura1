const mongoose = require('mongoose');

const vendorSchema = new mongoose.Schema({
  firstName: { type: String, required: true },
  lastName:  { type: String, required: true },
  email:     { type: String, required: true, unique: true },
  phone:     { type: String, required: true, unique: true },
  password:  { type: String, required: true },
  
  role:      { type: String, enum: ['Parlor', 'Wedding Shop'], required: true },
  isApproved: {
    type: Boolean,
    default: false
  },
  isRejected: {
    type: Boolean,
    default: false
  }
  

}, { timestamps: true });

module.exports = mongoose.model('Vendor', vendorSchema);
