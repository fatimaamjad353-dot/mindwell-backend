// src/controllers/session.controller.js
const Session = require('../models/Session');
const Psychiatrist = require('../models/Psychiatrist');
const Patient = require('../models/Patient');

// ─── Search Psychiatrists ──────────────────────────
const searchPsychiatrists = async (req, res) => {
    try {
        const { specialization, city } = req.query;
        
        let filter = { isAvailable: true, accountStatus: 'Authorized' };
        
        if (specialization) {
            filter.specialization = { $regex: specialization, $options: 'i' };
        }
        if (city) {
            filter.hospital = { $regex: city, $options: 'i' };
        }
        
        const psychiatrists = await Psychiatrist.find(filter).select('-password');
        
        res.status(200).json({
            success: true,
            count: psychiatrists.length,
            data: psychiatrists
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// ─── Search by Specialization ──────────────────────
const searchBySpecialization = async (req, res) => {
    try {
        const { specialization } = req.query;
        
        if (!specialization) {
            return res.status(400).json({
                success: false,
                message: 'Specialization is required'
            });
        }
        
        const psychiatrists = await Psychiatrist.find({
            specialization: { $regex: specialization, $options: 'i' },
            isAvailable: true,
            accountStatus: 'Authorized'
        }).select('-password');
        
        res.status(200).json({
            success: true,
            count: psychiatrists.length,
            data: psychiatrists
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// ─── Book Session ──────────────────────────────────
const bookSession = async (req, res) => {
    try {
        const { psychiatristId, dateTime, sessionType, agreedRate, notes, bookingSource } = req.body;

        // Validate required fields
        if (!psychiatristId || !dateTime || !sessionType || !agreedRate) {
            return res.status(400).json({
                success: false,
                message: 'Please provide psychiatristId, dateTime, sessionType, and agreedRate'
            });
        }

        // Check if psychiatrist exists
        const psychiatrist = await Psychiatrist.findById(psychiatristId);
        if (!psychiatrist) {
            return res.status(404).json({
                success: false,
                message: 'Psychiatrist not found'
            });
        }

        // ✅ Use correct field names matching the Session model
        const session = await Session.create({
            patientId: req.user._id,
            psychiatristId,
            dateTime: new Date(dateTime),
            sessionType,           // 'Audio', 'Video', 'Text'
            agreedRate,
            notes: notes || '',
            bookingSource: bookingSource || 'Manual',
            status: 'Pending'      // ✅ Capital P matches enum
        });

        res.status(201).json({
            success: true,
            message: 'Session booked successfully',
            data: session
        });

    } catch (error) {
        console.error('Book Session Error:', error.message);
        res.status(500).json({ success: false, message: error.message });
    }
};

// ─── Get My Sessions ──────────────────────────────
const getMySessions = async (req, res) => {
    try {
        const sessions = await Session.find({
            patientId: req.user._id
        })
        .populate('psychiatristId', 'name email specialization')
        .sort({ createdAt: -1 });
        
        res.status(200).json({
            success: true,
            count: sessions.length,
            data: sessions
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// ─── Cancel Session ──────────────────────────────
const cancelSession = async (req, res) => {
    try {
        const session = await Session.findById(req.params.id);
        
        if (!session) {
            return res.status(404).json({
                success: false,
                message: 'Session not found'
            });
        }
        
        if (session.patientId.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: 'You can only cancel your own sessions'
            });
        }

        // ✅ Capital C matches enum
        session.status = 'Cancelled';
        await session.save();
        
        res.status(200).json({
            success: true,
            message: 'Session cancelled successfully',
            data: session
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// ─── Rate Session ──────────────────────────────────
const rateSession = async (req, res) => {
    try {
        const { rating, feedback } = req.body;
        const session = await Session.findById(req.params.id);
        
        if (!session) {
            return res.status(404).json({
                success: false,
                message: 'Session not found'
            });
        }
        
        if (session.patientId.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: 'You can only rate your own sessions'
            });
        }

        // ✅ Use correct field names from model
        session.patientRating = rating;
        session.patientFeedback = feedback || '';
        await session.save();
        
        res.status(200).json({
            success: true,
            message: 'Session rated successfully',
            data: session
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// ─── Get Session by ID ─────────────────────────────
const getSessionById = async (req, res) => {
    try {
        const session = await Session.findById(req.params.id)
            .populate('patientId', 'name email')
            .populate('psychiatristId', 'name email specialization');
        
        if (!session) {
            return res.status(404).json({
                success: false,
                message: 'Session not found'
            });
        }
        
        res.status(200).json({
            success: true,
            data: session
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

module.exports = {
    searchPsychiatrists,
    searchBySpecialization,
    bookSession,
    getMySessions,
    cancelSession,
    rateSession,
    getSessionById
};