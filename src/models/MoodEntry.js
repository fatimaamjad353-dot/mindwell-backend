// src/models/MoodEntry.js
const mongoose = require('mongoose');

const moodEntrySchema = new mongoose.Schema({
    // ─── Patient Reference ──────────────────────────
    patientId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Patient',
        required: true
    },

    // ─── Mood Data ──────────────────────────────────
    moodScore: {
        type: Number,
        required: true,
        min: 1,
        max: 10
    },

    emotion: {
        type: String,
        enum: ['Sad', 'Anxious', 'Angry', 'Hopeless', 'Numb', 'Overwhelmed', 'Lonely', 'Tired', 'Scared', 'Empty', 'Happy', 'Neutral', 'Calm', 'Excited', 'Grateful'],
        default: 'Neutral'
    },

    note: {
        type: String,
        default: ''
    },

    // ─── ADD THIS SECTION ──────────────────────────
    // ⬇️ ⬇️ ⬇️ PUT IT HERE ⬇️ ⬇️ ⬇️
    moodType: {
        type: String,
        enum: ['morning', 'afternoon', 'evening', 'night'],
        default: 'evening'
    },
    // ⬆️ ⬆️ ⬆️ PUT IT HERE ⬆️ ⬆️ ⬆️

    // ─── AI Analysis ──────────────────────────────────
    aiAnalysis: {
        sentiment: {
            type: String,
            enum: ['positive', 'negative', 'neutral'],
            default: 'neutral'
        },
        riskLevel: {
            type: String,
            enum: ['Low', 'Medium', 'High'],
            default: 'Low'
        },
        diagnosis: {
            type: String,
            default: 'Unknown'
        },
        severity: {
            type: Number,
            min: 1,
            max: 10,
            default: 5
        }
    },

    // ─── Timestamps ──────────────────────────────────
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('MoodEntry', moodEntrySchema);