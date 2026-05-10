const Admin = require('../models/Admin');
const Patient = require('../models/Patient');
const Psychiatrist = require('../models/Psychiatrist');
const Session = require('../models/Session');
const Payment = require('../models/Payment');
const MoodEntry = require('../models/MoodEntry');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

// Generate Token
const generateToken = (id, role) => {
  return jwt.sign(
    { id, role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN }
  );
};

// ─── ADMIN REGISTER ───────────────────────────────
const registerAdmin = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all fields'
      });
    }

    const existingAdmin = await Admin.findOne({ email });
    if (existingAdmin) {
      return res.status(400).json({
        success: false,
        message: 'Admin already exists'
      });
    }

    const admin = await Admin.create({
      name,
      email,
      password
    });

    const token = generateToken(admin._id, 'admin');

    res.status(201).json({
      success: true,
      message: 'Admin registered successfully',
      token,
      data: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: 'admin'
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ─── ADMIN LOGIN ──────────────────────────────────
const loginAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password'
      });
    }

    const admin = await Admin.findOne({ email });
    if (!admin) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    const isMatch = await admin.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    const token = generateToken(admin._id, 'admin');

    res.status(200).json({
      success: true,
      message: 'Admin login successful',
      token,
      data: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: 'admin'
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ─── GET DASHBOARD STATS ──────────────────────────
const getDashboardStats = async (req, res) => {
  try {
    const totalPatients = await Patient.countDocuments();
    const totalPsychiatrists = await Psychiatrist.countDocuments();
    const totalSessions = await Session.countDocuments();
    const totalPayments = await Payment.countDocuments({
      status: 'Completed'
    });
    const totalMoodEntries = await MoodEntry.countDocuments();

    const pendingPsychiatrists = await Psychiatrist.countDocuments({
      accountStatus: 'Pending'
    });

    const completedSessions = await Session.countDocuments({
      status: 'Completed'
    });

    const pendingSessions = await Session.countDocuments({
      status: 'Pending'
    });

    // Total revenue
    const revenueData = await Payment.aggregate([
      { $match: { status: 'Completed' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    const totalRevenue = revenueData[0]?.total || 0;

    res.status(200).json({
      success: true,
      data: {
        totalPatients,
        totalPsychiatrists,
        pendingPsychiatrists,
        totalSessions,
        completedSessions,
        pendingSessions,
        totalPayments,
        totalRevenue,
        totalMoodEntries
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ─── GET ALL PATIENTS ─────────────────────────────
const getAllPatients = async (req, res) => {
  try {
    const patients = await Patient.find()
      .select('-password')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: patients.length,
      data: patients
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ─── GET ALL PSYCHIATRISTS ────────────────────────
const getAllPsychiatrists = async (req, res) => {
  try {
    const psychiatrists = await Psychiatrist.find()
      .select('-password -twoFactorSecret')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: psychiatrists.length,
      data: psychiatrists
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ─── GET PENDING PSYCHIATRISTS ────────────────────
const getPendingPsychiatrists = async (req, res) => {
  try {
    const psychiatrists = await Psychiatrist.find({
      accountStatus: 'Pending'
    }).select('-password -twoFactorSecret');

    res.status(200).json({
      success: true,
      count: psychiatrists.length,
      data: psychiatrists
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ─── VERIFY PSYCHIATRIST ──────────────────────────
const verifyPsychiatrist = async (req, res) => {
  try {
    const { status } = req.body;

    if (!['Authorized', 'Rejected'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be Authorized or Rejected'
      });
    }

    const psychiatrist = await Psychiatrist.findByIdAndUpdate(
      req.params.id,
      { accountStatus: status },
      { new: true }
    ).select('-password');

    if (!psychiatrist) {
      return res.status(404).json({
        success: false,
        message: 'Psychiatrist not found'
      });
    }

    res.status(200).json({
      success: true,
      message: `Psychiatrist ${status} successfully`,
      data: psychiatrist
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ─── SUSPEND USER ACCOUNT ─────────────────────────
const suspendPatient = async (req, res) => {
  try {
    const patient = await Patient.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    ).select('-password');

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Patient account suspended',
      data: patient
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ─── SUSPEND PSYCHIATRIST ─────────────────────────
const suspendPsychiatrist = async (req, res) => {
  try {
    const psychiatrist = await Psychiatrist.findByIdAndUpdate(
      req.params.id,
      { accountStatus: 'Suspended' },
      { new: true }
    ).select('-password');

    if (!psychiatrist) {
      return res.status(404).json({
        success: false,
        message: 'Psychiatrist not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Psychiatrist account suspended',
      data: psychiatrist
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ─── GET ALL SESSIONS ─────────────────────────────
const getAllSessions = async (req, res) => {
  try {
    const sessions = await Session.find()
      .populate('patientId', 'name email')
      .populate('psychiatristId', 'name specialization')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: sessions.length,
      data: sessions
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ─── GET ALL PAYMENTS ─────────────────────────────
const getAllPayments = async (req, res) => {
  try {
    const payments = await Payment.find()
      .populate('patientId', 'name email')
      .populate('psychiatristId', 'name')
      .populate('sessionId', 'dateTime sessionType')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: payments.length,
      data: payments
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

module.exports = {
  registerAdmin,
  loginAdmin,
  getDashboardStats,
  getAllPatients,
  getAllPsychiatrists,
  getPendingPsychiatrists,
  verifyPsychiatrist,
  suspendPatient,
  suspendPsychiatrist,
  getAllSessions,
  getAllPayments
};