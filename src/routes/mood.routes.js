const express = require('express');
const router = express.Router();
const {
  logMood,
  getAllMoods,
  getTodayMood,
  getWeeklySummary,
  deleteMoodEntry
} = require('../controllers/mood.controller');

const { protect } = require('../middleware/auth.middleware');

// All routes protected — patient must be logged in
router.post('/log',          protect, logMood);
router.get('/all',           protect, getAllMoods);
router.get('/today',         protect, getTodayMood);
router.get('/weekly',        protect, getWeeklySummary);
router.delete('/:id',        protect, deleteMoodEntry);

module.exports = router;