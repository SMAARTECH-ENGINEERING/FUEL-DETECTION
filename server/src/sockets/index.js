const logger = require('../config/logger');
const registerGpsNamespace = require('./gps.namespace');
const registerNotificationsNamespace = require('./notifications.namespace');

/**
 * Socket.IO bootstrap. Domain namespaces (GPS tracking, alerts, etc.) are
 * registered here as each module needs them; this module also wires the
 * base default-namespace connection lifecycle and logging.
 * @param {import('socket.io').Server} io
 */
const initSockets = (io) => {
  io.on('connection', (socket) => {
    logger.info(`Socket connected: ${socket.id}`);

    socket.on('disconnect', (reason) => {
      logger.info(`Socket disconnected: ${socket.id} (${reason})`);
    });
  });

  registerGpsNamespace(io);
  registerNotificationsNamespace(io);
};

module.exports = initSockets;
