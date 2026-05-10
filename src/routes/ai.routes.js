const express = require('express');
const router = express.Router();
const {
  sendMessage,
  getChatHistory,
  getSingleChat,
  getRiskScore
} = require('../controllers/ai.controller');

const { protect } = require('../middleware/auth.middleware');

router.post('/chat',           protect, sendMessage);
router.get('/history',         protect, getChatHistory);
router.get('/chat/:id',        protect, getSingleChat);
router.get('/risk-score',      protect, getRiskScore);

module.exports = router;