const dns = require('dns');
const mongoose = require('mongoose');
const env = require('./env');
const logger = require('./logger');

// Some local network setups (e.g. a VPN client redirecting system DNS to a
// 127.0.0.1 proxy that isn't always running) break Node's own DNS resolver
// for the `mongodb+srv://` SRV lookup with ECONNREFUSED, even though the OS's
// own resolver (nslookup, browsers) works fine. Pointing Node's resolver at
// known-good public DNS servers sidesteps that regardless of local network config.
dns.setServers(['8.8.8.8', '1.1.1.1']);

mongoose.set('strictQuery', true);

let retryCount = 0;
const MAX_RETRIES = 5;

const connectDB = async () => {
  try {
    await mongoose.connect(env.mongoUri, {
      maxPoolSize: 20,
      serverSelectionTimeoutMS: 10000,
    });
    retryCount = 0;
    logger.info(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
  } catch (err) {
    logger.error(`MongoDB connection error: ${err.message}`);
    if (retryCount < MAX_RETRIES) {
      retryCount += 1;
      const delay = retryCount * 2000;
      logger.warn(`Retrying MongoDB connection in ${delay}ms (attempt ${retryCount}/${MAX_RETRIES})`);
      setTimeout(connectDB, delay);
    } else {
      logger.error('MongoDB connection failed after max retries. Exiting process.');
      process.exit(1);
    }
  }
};

mongoose.connection.on('disconnected', () => {
  logger.warn('MongoDB disconnected. Attempting to reconnect...');
});

mongoose.connection.on('reconnected', () => {
  logger.info('MongoDB reconnected.');
});

module.exports = connectDB;
