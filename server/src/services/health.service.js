const mongoose = require('mongoose');
const env = require('../config/env');

const MONGO_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

const getHealthStatus = () => ({
  uptimeSeconds: Math.floor(process.uptime()),
  timestamp: new Date().toISOString(),
  environment: env.nodeEnv,
  database: MONGO_STATES[mongoose.connection.readyState] || 'unknown',
});

module.exports = { getHealthStatus };
