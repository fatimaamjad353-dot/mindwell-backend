const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const psychiatristSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: 6
  },
  specialization: {
    type: String,
    required: [true, 'Specialization is required']
  },
  experience: {
    type: Number,
    default: 0
  },
  sessionRate: {
    type: Number,
    default: 0
  },
  licenseNo: {
    type: String,
    required: [true, 'License number is required']
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  isAvailable: {
    type: Boolean,
    default: true
  },
  status: {
    type: String,
    enum: ['Online', 'Away', 'Busy', 'Offline'],
    default: 'Offline'
  },
  rating: {
    type: Number,
    default: 0
  },
  twoFactorSecret: {
    type: String,
    default: null
  },
  twoFactorEnabled: {
    type: Boolean,
    default: false
  },
  licenseDocument: {
    type: String,
    default: null
  },
  accountStatus: {
    type: String,
    enum: ['Pending', 'Authorized', 'Suspended', 'Rejected'],
    default: 'Pending'
  }
}, { timestamps: true });

// Hash password before saving
psychiatristSchema.pre('save', async function() {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare password
psychiatristSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('Psychiatrist', psychiatristSchema);