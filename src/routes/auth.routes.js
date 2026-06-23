// src/routes/auth.routes.js
const express = require('express');
const router = express.Router();
const { 
    registerPatient, 
    loginPatient,
    registerPsychiatrist,
    loginPsychiatrist,
    registerAdmin,
    loginAdmin
} = require('../controllers/auth.controller');

// Patient routes
router.post('/patient/register', registerPatient);
router.post('/patient/login', loginPatient);

// Psychiatrist routes
router.post('/psychiatrist/register', registerPsychiatrist);
router.post('/psychiatrist/login', loginPsychiatrist);

// Admin routes
router.post('/admin/register', registerAdmin);
router.post('/admin/login', loginAdmin);

module.exports = router;