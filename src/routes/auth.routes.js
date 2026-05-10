const express = require('express');
const router = express.Router();

const {
  registerPatient,
  loginPatient,
  registerPsychiatrist,
  loginPsychiatrist
} = require('../controllers/auth.controller');

console.log('Routes loaded:', {
  registerPatient: typeof registerPatient,
  loginPatient: typeof loginPatient,
  registerPsychiatrist: typeof registerPsychiatrist,
  loginPsychiatrist: typeof loginPsychiatrist
});

router.post('/patient/register', registerPatient);
router.post('/patient/login', loginPatient);
router.post('/psychiatrist/register', registerPsychiatrist);
router.post('/psychiatrist/login', loginPsychiatrist);

module.exports = router;