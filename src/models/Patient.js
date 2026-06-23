const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const axios = require('axios');

const analyzePatientData = async (patientId) => {
  // ... (Your existing code to get moodEntries) ...
// 1. Get the data first!
  const moodEntries = await MoodEntry.find({ patientId }).sort({ timestamp: -1 });

  // 2. NOW use the AI logic we added
  const lastEntry = moodEntries[0]?.statement || "";

  let aiRisk = "Low";
  
  if (lastEntry) {
    try {
      const aiResponse = await axios.post('http://192.168.100.18:5000/predict', {
        message: lastEntry
      });
      // Override the manual logic with the Machine Learning result
      aiRisk = aiResponse.data.risk_level === 'suicide' ? 'High' : 'Low';
    } catch (err) {
      console.log("AI Server offline, using manual fallback.");
    }
  }

  // ... (Continue with your riskScore calculation) ...
};


const patientSchema = new mongoose.Schema({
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
  phone_no: {
    type: String,
    trim: true
  },
  app_language: {
    type: String,
    default: 'en'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isLoggedIn: {
    type: Boolean,
    default: false
  },
  registerDate: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

// Hash password before saving
patientSchema.pre('save', async function() {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});
// Compare password
patientSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('Patient', patientSchema);