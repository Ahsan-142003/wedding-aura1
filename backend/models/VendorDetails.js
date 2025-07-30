const mongoose = require('mongoose');

const vendorDetailsSchema = new mongoose.Schema({
  fullName: String,
  email: String,
  phone: String,
  role: String,
  cnicNumber: String,
  shopName: String,
  address: String,
  city: String,
  description: String,
  cnicFront: String,
  cnicBack: String,
  profilePicture: String,
  coverImage: String,
}, { timestamps: true });

module.exports = mongoose.model('VendorDetails', vendorDetailsSchema);
