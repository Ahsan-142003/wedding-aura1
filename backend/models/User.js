const mongoose = require('mongoose');


const userSchema = new mongoose.Schema({
  fullName: { type: String, default: '' },
  email: { type: String, unique: true },
  phone: { type: String, default: '' },
  alternatePhone: { type: String, default: '' },
  dob: { type: String, default: '' },
  gender: { type: String, default: '' },
  address: { type: String, default: '' },
  city: { type: String, default: '' },
  postalCode: { type: String, default: '' },
  password: String,
  UserImage: { type: String, default: '/uploads/userProfileImages/profile.avif' },
  // Vendors this user follows
  followedVendors: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Vendor' }],
  // OTP fields for authentication
  otp: { type: String, default: null },
  otpExpiry: { type: Date, default: null },
  // Password reset OTP flow
  passwordResetOtp: { type: String, default: null },
  passwordResetExpiry: { type: Date, default: null },
}, { timestamps: true });




module.exports = mongoose.model('User', userSchema);
