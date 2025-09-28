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
  }
}, { timestamps: true });

const Admin = mongoose.model('Admin', adminSchema);

// Create default admin if none exists
Admin.findOne().then(existing => {
  if (!existing) {
    Admin.create({ email: 'a@a.com', password: '123' });
  }
});

module.exports = Admin;
