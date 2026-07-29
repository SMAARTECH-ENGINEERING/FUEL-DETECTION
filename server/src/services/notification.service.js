const userRepository = require('../repositories/user.repository');
const notificationRepository = require('../repositories/notification.repository');
const sendEmail = require('../utils/sendEmail');
const eventBus = require('../utils/eventBus');
const logger = require('../config/logger');
const ApiError = require('../utils/ApiError');
const { ROLE_VALUES } = require('../constants/roles');
const { hasPermission } = require('../constants/rolePermissions');
const { NOTIFICATION_CHANNELS, NOTIFICATION_STATUSES } = require('../constants/notification');

const notifyUser = async (user, alert) => {
  const inAppNotification = await notificationRepository.create({
    user: user._id,
    company: alert.company,
    alert: alert._id,
    channel: NOTIFICATION_CHANNELS.IN_APP,
    status: NOTIFICATION_STATUSES.SENT,
    sentAt: new Date(),
  });
  // No meaningful "failed" state for a Socket.IO push — a disconnected
  // recipient isn't a delivery failure, just "not currently online".
  eventBus.emit('notification:in_app', { userId: user._id.toString(), notification: inAppNotification, alert });

  const emailNotification = await notificationRepository.create({
    user: user._id,
    company: alert.company,
    alert: alert._id,
    channel: NOTIFICATION_CHANNELS.EMAIL,
    status: NOTIFICATION_STATUSES.PENDING,
  });
  try {
    await sendEmail({
      to: user.email,
      subject: alert.title,
      html: `<p>${alert.message}</p><p>This is an automated alert from your fleet management system.</p>`,
    });
    await notificationRepository.updateById(emailNotification._id, {
      status: NOTIFICATION_STATUSES.SENT,
      sentAt: new Date(),
    });
  } catch (err) {
    await notificationRepository.updateById(emailNotification._id, {
      status: NOTIFICATION_STATUSES.FAILED,
      error: err.message,
    });
    logger.error(`Email notification failed for user ${user._id}: ${err.message}`);
  }
};

/**
 * Registered on the shared eventBus at module-load time, same pattern as
 * every detection listener since Module 11. Module 14 emits 'alert:created'
 * without knowing this module exists. Recipients are computed from the
 * permission matrix (whoever can act on alerts), not hardcoded, so this
 * stays correct if the matrix changes again.
 */
const handleAlertCreated = async (alert) => {
  try {
    const notifiableRoles = ROLE_VALUES.filter((role) => hasPermission(role, 'alert:manage'));
    const recipients = await userRepository.findActiveByCompanyAndRoles(alert.company, notifiableRoles);

    await Promise.all(recipients.map((user) => notifyUser(user, alert)));
  } catch (err) {
    logger.error(`Notification fan-out failed for alert ${alert._id}: ${err.message}`);
  }
};

eventBus.on('alert:created', handleAlertCreated);

const list = (queryString, requester) => {
  const baseFilter = { user: requester.id };
  if (queryString.read !== undefined) {
    baseFilter.readAt = queryString.read === 'true' || queryString.read === true ? { $ne: null } : null;
  }
  const { read, ...rest } = queryString;
  return notificationRepository.list(rest, baseFilter);
};

const getUnreadCount = async (requester) => {
  const count = await notificationRepository.countUnread(requester.id);
  return { unreadCount: count };
};

const markAsRead = async (id, requester) => {
  const notification = await notificationRepository.findById(id);
  if (!notification) throw ApiError.notFound('Notification not found');
  if (notification.user.toString() !== requester.id) {
    throw ApiError.forbidden('You do not have access to this notification');
  }
  if (notification.readAt) return notification;
  return notificationRepository.updateById(id, { readAt: new Date() });
};

const markAllAsRead = async (requester) => {
  const result = await notificationRepository.markManyAsRead(requester.id);
  return { matched: result.matchedCount, modified: result.modifiedCount };
};

module.exports = { list, getUnreadCount, markAsRead, markAllAsRead };
