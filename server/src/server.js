const http = require('http');
const { Server } = require('socket.io');

const env = require('./config/env');
const logger = require('./config/logger');
const connectDB = require('./config/db');
const corsOptions = require('./config/corsOptions');
const app = require('./app');
const initSockets = require('./sockets');
const { scheduleStaleTripCleanup } = require('./jobs/staleTripCleanup.job');
const { scheduleMaintenanceDueCheck } = require('./jobs/maintenanceDueCheck.job');
const { scheduleTrialExpirationCheck } = require('./jobs/trialExpiration.job');

const httpServer = http.createServer(app);

const io = new Server(httpServer, {
  cors: corsOptions,
});
initSockets(io);
app.set('io', io);

let server;

const start = async () => {
  await connectDB();
  server = httpServer.listen(env.port, () => {
    logger.info(`${env.appName} running in ${env.nodeEnv} mode on port ${env.port}`);
    logger.info(`API docs available at http://localhost:${env.port}/api-docs`);
  });
  scheduleStaleTripCleanup();
  scheduleMaintenanceDueCheck();
  scheduleTrialExpirationCheck();
};

const shutdown = (signal) => {
  logger.info(`${signal} received. Shutting down gracefully...`);
  if (server) {
    server.close(() => {
      logger.info('HTTP server closed.');
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

process.on('unhandledRejection', (reason) => {
  logger.error(`Unhandled Rejection: ${reason instanceof Error ? reason.stack : reason}`);
});

process.on('uncaughtException', (err) => {
  logger.error(`Uncaught Exception: ${err.stack}`);
  process.exit(1);
});

start();

module.exports = { httpServer, io };
