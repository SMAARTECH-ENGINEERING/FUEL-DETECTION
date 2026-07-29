const jwt = require('jsonwebtoken');
const env = require('../config/env');
const logger = require('../config/logger');
const userRepository = require('../repositories/user.repository');
const eventBus = require('../utils/eventBus');

const userRoom = (userId) => `user:${userId}`;

/**
 * Live in-app notification push. Unlike /gps's company-wide room, this joins
 * a personal per-user room — notifications are inherently self-scoped, the
 * same reasoning as the REST endpoints needing no RBAC permission at all.
 * No Socket.IO code lives in notification.service.js itself; it only emits
 * 'notification:in_app' on the shared eventBus, and this is the only thing
 * that subscribes to it.
 */
const registerNotificationsNamespace = (io) => {
  const notificationsNamespace = io.of('/notifications');

  notificationsNamespace.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.query?.token;
      if (!token) {
        next(new Error('Authentication token is required'));
        return;
      }

      const decoded = jwt.verify(token, env.jwt.accessSecret);
      const user = await userRepository.findById(decoded.sub);
      if (!user || !user.isActive) {
        next(new Error('Invalid or inactive user'));
        return;
      }

      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Invalid authentication token'));
    }
  });

  notificationsNamespace.on('connection', (socket) => {
    const { user } = socket;
    socket.join(userRoom(user._id.toString()));

    logger.info(`Notifications socket connected: user=${user._id} socket=${socket.id}`);

    socket.on('disconnect', (reason) => {
      logger.info(`Notifications socket disconnected: socket=${socket.id} (${reason})`);
    });
  });

  eventBus.on('notification:in_app', ({ userId, notification, alert }) => {
    notificationsNamespace.to(userRoom(userId)).emit('notification:new', {
      notification,
      alert: {
        _id: alert._id,
        vehicle: alert.vehicle,
        severity: alert.severity,
        title: alert.title,
        message: alert.message,
      },
    });
  });
};

module.exports = registerNotificationsNamespace;
