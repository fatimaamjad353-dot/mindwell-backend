// src/models/Psychiatrist.js
const mongoose = require('mongoose');

const psychiatristSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    phone_no: { type: String, required: true },
    specializations: { type: [String], default: [] },
    experience_years: { type: Number, default: 0 },
    session_rate: { type: Number, default: 2000 },
    languages: { type: [String], default: ['English', 'Urdu'] },
    license_number: { type: String, required: true, unique: true },  // ← Check this field name
    isVerified: { type: Boolean, default: false },
    isAvailable: { type: Boolean, default: true },
    avg_rating: { type: Number, default: 0 },
    total_patients: { type: Number, default: 0 },
    hospital: { type: String, default: '' },
    contact: { type: String, default: '' },
    accepts_emergency: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('Psychiatrist', psychiatristSchema);