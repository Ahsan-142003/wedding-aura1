const mongoose = require('mongoose');

const adminSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true
  },
  // OTP fields for authentication
  otp: { type: String, default: null },
  otpExpiry: { type: Date, default: null }
}, { timestamps: true });

const Admin = mongoose.model('Admin', adminSchema);

// Do not perform DB operations at module import time (they may run before mongoose connects).
// Export a helper to initialize a default admin after the DB connection is established.
Admin.initDefaultAdmin = async function() {
  try {
    const existing = await Admin.findOne();
    if (!existing) {
      await Admin.create({ email: 'a@a.com', password: '123' });
      console.log('Default admin created');
    }
  } catch (err) {
    console.error('initDefaultAdmin error:', err.message || err);
  }
};

module.exports = Admin;


