require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: '✅ MindWell API is running'
  });
});

// ─── Routes ──────────────────────────────────────
app.use('/api/auth',    require('./src/routes/auth.routes'));
app.use('/api/mood',    require('./src/routes/mood.routes'));
app.use('/api/ai',      require('./src/routes/ai.routes'));
app.use('/api/session', require('./src/routes/session.routes'));
app.use('/api/payment', require('./src/routes/payment.routes'));
app.use('/api/admin',   require('./src/routes/admin.routes'));

// ─── 404 Handler ──────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`
  });
});

// ─── Error Handler ────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Global Error:', err.stack);
  res.status(500).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
});

module.exports = app;