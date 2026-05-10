const mongoose = require('mongoose');

const chatbotSchema = new mongoose.Schema({
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: true
  },
  chat_text: {
    type: String,
    required: true,
    trim: true
  },
  isFinished: {
    type: Boolean,
    default: false
  },
  intent_recognition: {
    type: String,
    enum: [
      'greeting',
      'mood_checkin',
      'crisis',
      'anxiety',
      'depression',
      'stress',
      'coping_strategy',
      'therapy_request',
      'general',
      'farewell'
    ],
    default: 'general'
  },
  greeting: {
    type: String,
    default: ''
  },
  messages: [{
    sender: {
      type: String,
      enum: ['patient', 'ai'],
      required: true
    },
    message: {
      type: String,
      required: true
    },
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],
  riskLevel: {
    type: String,
    enum: ['Low', 'Medium', 'High'],
    default: 'Low'
  },
  escalatedToHuman: {
    type: Boolean,
    default: false
  },
  sessionDate: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

module.exports = mongoose.model('Chatbot', chatbotSchema);