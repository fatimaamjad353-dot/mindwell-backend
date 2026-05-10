const Patient = require('../models/Patient');
const Psychiatrist = require('../models/Psychiatrist');
const jwt = require('jsonwebtoken');

// Generate JWT Token
const generateToken = (id, role) => {
  return jwt.sign(
    { id, role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN }
  );
};

// ─── PATIENT REGISTER ─────────────────────────────
const registerPatient = async (req, res) => {
  try {
    const { name, email, password, phone_no } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email and password'
      });
    }

    const existingPatient = await Patient.findOne({ email });
    if (existingPatient) {
      return res.status(400).json({
        success: false,
        message: 'Email already registered'
      });
    }

    const patient = await Patient.create({
      name,
      email,
      password,
      phone_no
    });

    const token = generateToken(patient._id, 'patient');

    res.status(201).json({
      success: true,
      message: 'Patient registered successfully',
      token,
      data: {
        id: patient._id,
        name: patient.name,
        email: patient.email,
        role: 'patient'
      }
    });

  } catch (error) {
    console.error('Register Error:', error.message);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ─── PATIENT LOGIN ────────────────────────────────
const loginPatient = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password'
      });
    }

    const patient = await Patient.findOne({ email });
    if (!patient) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    const isMatch = await patient.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    patient.isLoggedIn = true;
    await patient.save();

    const token = generateToken(patient._id, 'patient');

    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      data: {
        id: patient._id,
        name: patient.name,
        email: patient.email,
        role: 'patient'
      }
    });

  } catch (error) {
    console.error('Login Error:', error.message);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ─── PSYCHIATRIST REGISTER ────────────────────────
const registerPsychiatrist = async (req, res) => {
  try {
    const { name, email, password, specialization, experience, licenseNo, sessionRate } = req.body;

    if (!name || !email || !password || !specialization || !licenseNo) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields'
      });
    }

    const existingPsych = await Psychiatrist.findOne({ email });
    if (existingPsych) {
      return res.status(400).json({
        success: false,
        message: 'Email already registered'
      });
    }

    const psychiatrist = await Psychiatrist.create({
      name,
      email,
      password,
      specialization,
      experience,
      licenseNo,
      sessionRate
    });

    res.status(201).json({
      success: true,
      message: 'Registration successful. Waiting for admin verification.',
      data: {
        id: psychiatrist._id,
        name: psychiatrist.name,
        email: psychiatrist.email,
        accountStatus: psychiatrist.accountStatus,
        role: 'psychiatrist'
      }
    });

  } catch (error) {
    console.error('Psychiatrist Register Error:', error.message);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ─── PSYCHIATRIST LOGIN ───────────────────────────
const loginPsychiatrist = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password'
      });
    }

    const psychiatrist = await Psychiatrist.findOne({ email });
    if (!psychiatrist) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    if (psychiatrist.accountStatus !== 'Authorized') {
      return res.status(403).json({
        success: false,
        message: `Account is ${psychiatrist.accountStatus}. Please wait for admin verification.`
      });
    }

    const isMatch = await psychiatrist.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    const token = generateToken(psychiatrist._id, 'psychiatrist');

    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      data: {
        id: psychiatrist._id,
        name: psychiatrist.name,
        email: psychiatrist.email,
        specialization: psychiatrist.specialization,
        role: 'psychiatrist'
      }
    });

  } catch (error) {
    console.error('Psychiatrist Login Error:', error.message);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

module.exports = {
  registerPatient,
  loginPatient,
  registerPsychiatrist,
  loginPsychiatrist
};