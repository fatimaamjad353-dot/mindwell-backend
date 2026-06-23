// src/routes/session.routes.js
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth.middleware');
const {
    searchPsychiatrists,
    searchBySpecialization,
    bookSession,
    getMySessions,
    cancelSession,
    rateSession,
    getSessionById  // ← Make sure this is imported
} = require('../controllers/session.controller');

// All routes are protected
router.use(protect);

// ─── Specific routes (no :id) go FIRST ────────────
router.get('/search', searchPsychiatrists);
router.get('/search/specialization', searchBySpecialization);
router.get('/my', getMySessions);
router.post('/book', bookSession);

// ─── Routes with :id go LAST ──────────────────────
router.get('/:id', getSessionById);
router.delete('/:id', cancelSession);
router.post('/:id/rate', rateSession);

module.exports = router;