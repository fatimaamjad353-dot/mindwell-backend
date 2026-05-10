const express = require('express');
const router = express.Router();
const {
  searchPsychiatrists,
  getPsychiatristProfile,
  bookSession,
  getMySessions,
  getSessionDetails,
  cancelSession,
  rateSession,
  getPsychiatristSessions,
  updateSessionStatus
} = require('../controllers/session.controller');

const { protect } = require('../middleware/auth.middleware');

// ─── Patient Routes ───────────────────────────────
router.get('/psychiatrists',          protect, searchPsychiatrists);
router.get('/psychiatrist/:id',       protect, getPsychiatristProfile);
router.post('/book',                  protect, bookSession);
router.get('/my-sessions',            protect, getMySessions);
router.get('/:id',                    protect, getSessionDetails);
router.put('/cancel/:id',             protect, cancelSession);
router.post('/rate/:id',              protect, rateSession);

// ─── Psychiatrist Routes ──────────────────────────
router.get('/psych/my-sessions',      protect, getPsychiatristSessions);
router.put('/psych/status/:id',       protect, updateSessionStatus);

module.exports = router;