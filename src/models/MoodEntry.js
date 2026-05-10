const mongoose = require('mongoose');

const moodEntrySchema = new mongoose.Schema({
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: true
  },
  moodScore: {
    type: Number,
    required: true,
    min: 1,
    max: 10
  },
  moodType: {
    type: String,
    enum: [
      'Happy',
      'Sad',
      'Anxious',
      'Angry',
      'Stressed',
      'Calm',
      'Depressed',
      'Excited',
      'Tired',
      'Neutral'
    ],
    required: true
  },
  notes: {
    type: String,
    trim: true,
    default: ''
  },
  activities: [{
    type: String,
    enum: [
      'Exercise',
      'Reading',
      'Meditation',
      'Socializing',
      'Working',
      'Sleeping',
      'Eating',
      'Walking',
      'Gaming',
      'Other'
    ]
  }],
  timestamp: {
    type: Date,
    default: Date.now
  },
  aiAnalysis: {
    sentiment: {
      type: String,
      enum: ['Positive', 'Negative', 'Neutral'],
      default: 'Neutral'
    },
    riskLevel: {
      type: String,
      enum: ['Low', 'Medium', 'High'],
      default: 'Low'
    },
    suggestion: {
      type: String,
      default: ''
    }
  }
}, { timestamps: true });

module.exports = mongoose.model('MoodEntry', moodEntrySchema);