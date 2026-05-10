const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/admin.controller');

const { protectAdmin } = require('../middleware/admin.middleware');

// ─── Auth Routes (No Protection) ─────────────────
router.post('/register',  registerAdmin);
router.post('/login',     loginAdmin);

// ─── Protected Admin Routes ───────────────────────
router.get('/dashboard',          protectAdmin, getDashboardStats);
router.get('/patients',           protectAdmin, getAllPatients);
router.get('/psychiatrists',      protectAdmin, getAllPsychiatrists);
router.get('/psychiatrists/pending', protectAdmin, getPendingPsychiatrists);
router.put('/psychiatrists/verify/:id', protectAdmin, verifyPsychiatrist);
router.put('/patients/suspend/:id',  protectAdmin, suspendPatient);
router.put('/psychiatrists/suspend/:id', protectAdmin, suspendPsychiatrist);
router.get('/sessions',           protectAdmin, getAllSessions);
router.get('/payments',           protectAdmin, getAllPayments);

module.exports = router;