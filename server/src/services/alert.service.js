const alertRepository = require('../repositories/alert.repository');
const eventBus = require('../utils/eventBus');
const logger = require('../config/logger');
const ApiError = require('../utils/ApiError');
const { ROLES } = require('../constants/roles');
const { hasPermission } = require('../constants/rolePermissions');
const { ALERT_TYPES, ALERT_SOURCE_MODELS, ALERT_SEVERITIES, ALERT_STATUSES } = require('../constants/alert');

const describeTheftAlert = (theftAlert) => {
  const title = `Possible fuel theft detected (${theftAlert.severity} severity)`;
  const stationaryNote = theftAlert.wasStationary ? ' while the vehicle was stationary' : '';
  const message = `A ${theftAlert.dropPercent}% fuel drop (${theftAlert.dropLiters}L) was detected${stationaryNote}.`;
  return { title, message };
};

const describeGeofenceEvent = (geofenceEvent) => {
  const action = geofenceEvent.eventType === 'enter' ? 'entered' : 'exited';
  const title = `Vehicle ${action} geofence "${geofenceEvent.geofenceName}"`;
  const message = `The vehicle ${action} the "${geofenceEvent.geofenceName}" zone at ${new Date(geofenceEvent.timestamp).toISOString()}.`;
  return { title, message };
};

const describeMaintenanceDue = (schedule) => {
  const title = `Maintenance due: ${schedule.type.replace(/_/g, ' ')}`;
  const kmNote = schedule.nextDueOdometer !== null && schedule.nextDueOdometer !== undefined ? ` at ${schedule.nextDueOdometer} km` : '';
  const dateNote = schedule.nextDueDate ? ` by ${new Date(schedule.nextDueDate).toISOString().slice(0, 10)}` : '';
  const message = `Scheduled ${schedule.type.replace(/_/g, ' ')} is now due${kmNote}${dateNote}.`;
  return { title, message };
};

/**
 * Registered on the shared eventBus at module-load time, same pattern as
 * fuelEvent.service.js / theftAlert.service.js / trip.service.js. Module 12
 * emits 'theft:alert' without knowing this module exists; this is that
 * listener, and the only place a generic Alert gets created for it.
 */
const handleTheftAlert = async (theftAlert) => {
  try {
    const { title, message } = describeTheftAlert(theftAlert);

    const alert = await alertRepository.create({
      company: theftAlert.company,
      vehicle: theftAlert.vehicle,
      type: ALERT_TYPES.THEFT,
      sourceModel: ALERT_SOURCE_MODELS.THEFT_ALERT,
      sourceId: theftAlert._id,
      severity: theftAlert.severity,
      title,
      message,
    });

    // Fire-and-forget (unlike the awaited chain up to this point): the
    // Alert record itself is already reliably persisted, so a missed
    // proactive notification is recoverable the moment a recipient checks
    // their inbox — not data loss, unlike the detection chain above it.
    // Module 15 (Notifications) will subscribe to this without this module
    // ever knowing it exists.
    eventBus.emit('alert:created', alert);
  } catch (err) {
    logger.error(`Alert creation failed for theft alert ${theftAlert._id}: ${err.message}`);
  }
};

eventBus.on('theft:alert', handleTheftAlert);

/**
 * Module 16 emits 'geofence:event' the same way Module 12 emits
 * 'theft:alert' — this is the proof of the extensibility Module 14 was
 * designed for: a second real alert source, and none of this module's
 * list/read/dismiss logic below needed to change to accommodate it.
 */
const handleGeofenceEvent = async (geofenceEvent) => {
  try {
    const { title, message } = describeGeofenceEvent(geofenceEvent);

    const alert = await alertRepository.create({
      company: geofenceEvent.company,
      vehicle: geofenceEvent.vehicle,
      type: ALERT_TYPES.GEOFENCE,
      sourceModel: ALERT_SOURCE_MODELS.GEOFENCE_EVENT,
      sourceId: geofenceEvent._id,
      severity: ALERT_SEVERITIES.MEDIUM,
      title,
      message,
    });

    eventBus.emit('alert:created', alert);
  } catch (err) {
    logger.error(`Alert creation failed for geofence event ${geofenceEvent._id}: ${err.message}`);
  }
};

eventBus.on('geofence:event', handleGeofenceEvent);

/**
 * Module 17 emits 'maintenance:due' from two independent triggers (an
 * odometer-reading listener and a daily cron sweep) — this listener doesn't
 * need to know which one fired it. Third proof of Module 14's extensibility,
 * and this time sourceId points straight at the MaintenanceSchedule itself
 * rather than an intermediate event-log record — the schedule already
 * carries all the due-state there is.
 */
const handleMaintenanceDue = async (schedule) => {
  try {
    const { title, message } = describeMaintenanceDue(schedule);

    const alert = await alertRepository.create({
      company: schedule.company,
      vehicle: schedule.vehicle,
      type: ALERT_TYPES.MAINTENANCE,
      sourceModel: ALERT_SOURCE_MODELS.MAINTENANCE_SCHEDULE,
      sourceId: schedule._id,
      severity: ALERT_SEVERITIES.MEDIUM,
      title,
      message,
    });

    eventBus.emit('alert:created', alert);
  } catch (err) {
    logger.error(`Alert creation failed for maintenance schedule ${schedule._id}: ${err.message}`);
  }
};

eventBus.on('maintenance:due', handleMaintenanceDue);

const list = (queryString, requester) => {
  const baseFilter = requester.role === ROLES.SUPER_ADMIN ? {} : { company: requester.company };
  return alertRepository.list(queryString, baseFilter);
};

const getById = async (id, requester) => {
  const alert = await alertRepository.findById(id);
  if (!alert) throw ApiError.notFound('Alert not found');

  if (!hasPermission(requester.role, 'alert:read')) {
    throw ApiError.forbidden('You do not have permission to view this alert');
  }
  if (requester.role !== ROLES.SUPER_ADMIN && alert.company.toString() !== requester.company.toString()) {
    throw ApiError.forbidden('You do not have access to this alert');
  }
  return alert;
};

const assertManageable = (alert, requester) => {
  if (!hasPermission(requester.role, 'alert:manage')) {
    throw ApiError.forbidden('You do not have permission to manage this alert');
  }
  if (requester.role !== ROLES.SUPER_ADMIN && alert.company.toString() !== requester.company.toString()) {
    throw ApiError.forbidden('You do not have access to this alert');
  }
};

const markAsRead = async (id, requester) => {
  const alert = await alertRepository.findById(id);
  if (!alert) throw ApiError.notFound('Alert not found');
  assertManageable(alert, requester);

  if (alert.status === ALERT_STATUSES.DISMISSED) {
    throw ApiError.badRequest('Cannot change a dismissed alert');
  }
  return alertRepository.updateById(id, { status: ALERT_STATUSES.READ, readBy: requester.id, readAt: new Date() });
};

const markAsUnread = async (id, requester) => {
  const alert = await alertRepository.findById(id);
  if (!alert) throw ApiError.notFound('Alert not found');
  assertManageable(alert, requester);

  if (alert.status === ALERT_STATUSES.DISMISSED) {
    throw ApiError.badRequest('Cannot change a dismissed alert');
  }
  return alertRepository.updateById(id, { status: ALERT_STATUSES.UNREAD, readBy: null, readAt: null });
};

const dismiss = async (id, requester) => {
  const alert = await alertRepository.findById(id);
  if (!alert) throw ApiError.notFound('Alert not found');
  assertManageable(alert, requester);

  if (alert.status === ALERT_STATUSES.DISMISSED) {
    throw ApiError.badRequest('Alert is already dismissed');
  }
  return alertRepository.updateById(id, {
    status: ALERT_STATUSES.DISMISSED,
    dismissedBy: requester.id,
    dismissedAt: new Date(),
  });
};

const markAllAsRead = async (requester) => {
  if (!hasPermission(requester.role, 'alert:manage')) {
    throw ApiError.forbidden('You do not have permission to manage alerts');
  }
  const baseFilter = requester.role === ROLES.SUPER_ADMIN ? {} : { company: requester.company };
  const result = await alertRepository.markManyAsRead({ ...baseFilter, status: ALERT_STATUSES.UNREAD }, requester.id);
  return { matched: result.matchedCount, modified: result.modifiedCount };
};

module.exports = { list, getById, markAsRead, markAsUnread, dismiss, markAllAsRead };
