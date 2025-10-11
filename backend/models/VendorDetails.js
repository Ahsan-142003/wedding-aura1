const mongoose = require('mongoose');

const vendorDetailsSchema = new mongoose.Schema({
  firstName: { type: String, required: true },
  lastName:  { type: String, required: true },
  email: {
    type: String,
    required: true
  },
  phone: {
    type: String,
    required: true
  },
  role: {
    type: String,
    required: true,
    enum: ['Parlor', 'Wedding Shop'] // Assuming these are the only options
  },
  cnicNumber: {
    type: String,
    unique: true,
    // required: true
  },
  cnicIssueDate: {
    type: Date,
    // required: true
  },
  cnicExpiryDate: {
    type: Date,
    // required: true
  },
  dob: {
    type: Date,
    // required: true
  },
  gender: {
    type: String,
    // required: true,
    enum: ['Male', 'Female', 'Other']
  },
  shopName: {
    type: String,
    // required: true
  },
  address: {
    type: String,
    // required: true
  },
  city: {
    type: String,
    // required: true
  },
  description: String,
  cnicFront: {
    type: String,
    // required: true
  },
  cnicBack: {
    type: String,
    // required: true
  },
  profilePicture: String,
  paymentProof: String, // filename for payment image
  transactionId: String, // payment transaction/reference id
  bankName: { type: String },
  accountOwner: { type: String },
  // Additional fields that might be useful
  isSubmitted: {
    type: Boolean,
    default: false
  },
  isApproved: {
    type: Boolean,
    default: false
  },
  isRejected: {
    type: Boolean,
    default: false
  },
  // Followers: store references to User documents and a cached count
  followers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  followersCount: { type: Number, default: 0 },
  approvedAt: Date,
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin'
  }
}, { 
  timestamps: true 
});



module.exports = mongoose.model('VendorDetails', vendorDetailsSchema);