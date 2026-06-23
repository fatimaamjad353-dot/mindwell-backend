// server.js - Clean Node.js version
require('dotenv').config();

const app = require('./app');
const connectDB = require('./src/config/db');

// Use 3000 for Node.js to avoid clashing with Python on 5000
const PORT = 3000; 

const startServer = async () => {
  try {
    await connectDB();
    
    // Explicitly bind to 0.0.0.0 so your Android phone can connect
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`🚀 Node.js Backend is live!`);
      console.log(`Listening on: http://192.168.100.18:${PORT}`);
    });

  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();