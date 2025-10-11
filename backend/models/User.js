const mongoose = require('mongoose');


const userSchema = new mongoose.Schema({
  fullName: String,
  email: { type: String, unique: true },
  phone: { type: String, default: '' },
  dob: String,
  gender: String,
  address: { type: String, default: '' },
  password: String,
  UserImage: { type: String, default: '/uploads/userProfileImages/profile.avif' }, 
  // Vendors this user follows
  followedVendors: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Vendor' }],
}, { timestamps: true });




module.exports = mongoose.model('User', userSchema);
