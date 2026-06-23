// src/controllers/auth.controller.js
const Patient = require('../models/Patient');
const Psychiatrist = require('../models/Psychiatrist');
const Admin = require('../models/Admin');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// ─── Generate JWT Token ─────────────────────────────
const generateToken = (id, role) => {
    return jwt.sign({ id, role }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || '7d'
    });
};

// ─── Register Patient ────────────────────────────────
const registerPatient = async (req, res) => {
    try {
        const { name, email, password, phone_no } = req.body;

        const existingUser = await Patient.findOne({ email });
        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: 'User already exists with this email'
            });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const patient = await Patient.create({
            name,
            email,
            password: hashedPassword,
            phone_no
        });

        res.status(201).json({
            success: true,
            message: 'Patient registered successfully',
            user: {
                id: patient._id,
                name: patient.name,
                email: patient.email,
                role: 'patient'
            }
        });

    } catch (error) {
        console.error('Register error:', error.message);
        res.status(500).json({ success: false, message: error.message });
    }
};

// ─── Login Patient ────────────────────────────────────
const loginPatient = async (req, res) => {
    try {
        const { email, password } = req.body;

        const patient = await Patient.findOne({ email });
        if (!patient) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }

        const isMatch = await bcrypt.compare(password, patient.password);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }

        // ✅ Now includes role in token
        const token = generateToken(patient._id, 'patient');

        res.status(200).json({
            success: true,
            token,
            user: {
                id: patient._id,
                name: patient.name,
                email: patient.email,
                role: 'patient'
            }
        });

    } catch (error) {
        console.error('Login error:', error.message);
        res.status(500).json({ success: false, message: error.message });
    }
};

// ─── Register Psychiatrist ────────────────────────────
const registerPsychiatrist = async (req, res) => {
    try {
        const { name, email, password, phone_no, specialization, license_number } = req.body;

        const existingUser = await Psychiatrist.findOne({ email });
        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: 'Psychiatrist already exists with this email'
            });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const psychiatrist = await Psychiatrist.create({
            name,
            email,
            password: hashedPassword,
            phone_no,
            specialization,
            license_number,
            isVerified: false
        });

        res.status(201).json({
            success: true,
            message: 'Psychiatrist registered successfully. Awaiting admin verification.',
            user: {
                id: psychiatrist._id,
                name: psychiatrist.name,
                email: psychiatrist.email,
                role: 'psychiatrist',
                isVerified: psychiatrist.isVerified
            }
        });

    } catch (error) {
        console.error('Register psychiatrist error:', error.message);
        res.status(500).json({ success: false, message: error.message });
    }
};

// ─── Login Psychiatrist ──────────────────────────────
const loginPsychiatrist = async (req, res) => {
    try {
        const { email, password } = req.body;

        const psychiatrist = await Psychiatrist.findOne({ email });
        if (!psychiatrist) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }

        const isMatch = await bcrypt.compare(password, psychiatrist.password);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }

        if (!psychiatrist.isVerified) {
            return res.status(403).json({
                success: false,
                message: 'Account pending verification by admin'
            });
        }

        // ✅ Now includes role in token
        const token = generateToken(psychiatrist._id, 'psychiatrist');

        res.status(200).json({
            success: true,
            token,
            user: {
                id: psychiatrist._id,
                name: psychiatrist.name,
                email: psychiatrist.email,
                role: 'psychiatrist',
                isVerified: psychiatrist.isVerified
            }
        });

    } catch (error) {
        console.error('Login psychiatrist error:', error.message);
        res.status(500).json({ success: false, message: error.message });
    }
};

// ─── Register Admin ──────────────────────────────────
const registerAdmin = async (req, res) => {
    try {
        const { name, email, password, admin_secret } = req.body;

        if (admin_secret !== process.env.ADMIN_SECRET) {
            return res.status(403).json({ success: false, message: 'Invalid admin secret' });
        }

        const existingUser = await Admin.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ success: false, message: 'Admin already exists with this email' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const admin = await Admin.create({ name, email, password: hashedPassword });

        res.status(201).json({
            success: true,
            message: 'Admin registered successfully',
            user: {
                id: admin._id,
                name: admin.name,
                email: admin.email,
                role: 'admin'
            }
        });

    } catch (error) {
        console.error('Register admin error:', error.message);
        res.status(500).json({ success: false, message: error.message });
    }
};

// ─── Login Admin ──────────────────────────────────────
const loginAdmin = async (req, res) => {
    try {
        const { email, password } = req.body;

        const admin = await Admin.findOne({ email });
        if (!admin) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }

        const isMatch = await bcrypt.compare(password, admin.password);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }

        // ✅ Now includes role in token
        const token = generateToken(admin._id, 'admin');

        res.status(200).json({
            success: true,
            token,
            user: {
                id: admin._id,
                name: admin.name,
                email: admin.email,
                role: 'admin'
            }
        });

    } catch (error) {
        console.error('Login admin error:', error.message);
        res.status(500).json({ success: false, message: error.message });
    }
};

module.exports = {
    registerPatient,
    loginPatient,
    registerPsychiatrist,
    loginPsychiatrist,
    registerAdmin,
    loginAdmin
};