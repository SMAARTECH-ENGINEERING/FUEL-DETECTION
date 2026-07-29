const telemetryRepository = require('../repositories/telemetry.repository');
const theftAlertRepository = require('../repositories/theftAlert.repository');
const eventBus = require('../utils/eventBus');
const logger = require('../config/logger');
const ApiError = require('../utils/ApiError');
const settingsService = require('./settings.service');
const { ROLES } = require('../constants/roles');
const { hasPermission } = require('../constants/rolePermissions');
const { FUEL_EVENT_TYPES } = require('../constants/fuelMonitoring');
const { THEFT_ALERT_SEVERITIES, THEFT_ALERT_STATUSES } = require('../constants/theftAlert');

/**
 * Forward transitions only — a resolved/false_positive alert can't be
 * reopened. Reopening would be a deliberate policy decision to add later,
 * not something that should happen implicitly.
 */
const ALLOWED_TRANSITIONS = {
  [THEFT_ALERT_STATUSES.OPEN]: [
    THEFT_ALERT_STATUSES.ACKNOWLEDGED,
    THEFT_ALERT_STATUSES.RESOLVED,
    THEFT_ALERT_STATUSES.FALSE_POSITIVE,
  ],
  [THEFT_ALERT_STATUSES.ACKNOWLEDGED]: [THEFT_ALERT_STATUSES.RESOLVED, THEFT_ALERT_STATUSES.FALSE_POSITIVE],
  [THEFT_ALERT_STATUSES.RESOLVED]: [],
  [THEFT_ALERT_STATUSES.FALSE_POSITIVE]: [],
};

/**
 * Was the vehicle moving during the drop window? Distance (from odometer)
 * is preferred; peak speed is the fallback if odometer data is missing.
 * null means "no movement data available" — treated as "moving" downstream
 * (benefit of the doubt, to avoid over-alerting on sparse telemetry).
 * Thresholds are per-company configurable since Module 21 (Settings).
 */
const assessMovement = ({ distanceKm, maxSpeed }, thresholds) => {
  if (distanceKm !== null) return distanceKm <= thresholds.theftStationaryDistanceKm;
  if (maxSpeed !== null) return maxSpeed <= thresholds.theftStationarySpeedKmh;
  return null;
};

const computeSeverity = (magnitude, wasStationary, thresholds) => {
  if (wasStationary === true && magnitude >= thresholds.theftHighSeverityDropPercent) {
    return THEFT_ALERT_SEVERITIES.HIGH;
  }
  if (wasStationary === true) return THEFT_ALERT_SEVERITIES.MEDIUM;
  if (magnitude >= thresholds.theftHighSeverityDropPercent) return THEFT_ALERT_SEVERITIES.MEDIUM;
  return THEFT_ALERT_SEVERITIES.LOW;
};

/**
 * Registered on the shared eventBus at module-load time, same pattern as
 * fuelEvent.service.js. Only 'drop' events are theft-relevant — a refuel is
 * never suspicious.
 */
const handleFuelEvent = async (fuelEvent) => {
  try {
    if (fuelEvent.type !== FUEL_EVENT_TYPES.DROP) return;

    const thresholds = await settingsService.getEffectiveSettings(fuelEvent.company);
    const movement = await telemetryRepository.getMovementSummary(
      fuelEvent.vehicle,
      fuelEvent.previousTimestamp,
      fuelEvent.currentTimestamp
    );
    const wasStationary = assessMovement(movement, thresholds);
    const magnitude = Math.abs(fuelEvent.changePercent);
    const severity = computeSeverity(magnitude, wasStationary, thresholds);

    const alert = await theftAlertRepository.create({
      vehicle: fuelEvent.vehicle,
      company: fuelEvent.company,
      fuelEvent: fuelEvent._id,
      severity,
      dropPercent: magnitude,
      dropLiters: Math.abs(fuelEvent.changeLiters),
      distanceKm: movement.distanceKm,
      wasStationary,
      windowStart: fuelEvent.previousTimestamp,
      windowEnd: fuelEvent.currentTimestamp,
    });

    // Awaited (not fire-and-forget): Module 14 turns this into a generic,
    // persisted Alert inbox entry — a record users actually look at, not a
    // cosmetic UI feed — so it gets the same "durably processed before the
    // device's ingest request completes" guarantee as the rest of this
    // detection chain (telemetry:fuel -> fuel:event -> theft:alert). This
    // module still never imports or knows Module 14 exists; any error a
    // listener throws is caught by this function's own try/catch below.
    await eventBus.emitAsync('theft:alert', alert);
  } catch (err) {
    logger.error(`Theft alert detection failed for vehicle ${fuelEvent.vehicle}: ${err.message}`);
  }
};

eventBus.on('fuel:event', handleFuelEvent);

const list = (queryString, requester) => {
  const baseFilter = requester.role === ROLES.SUPER_ADMIN ? {} : { company: requester.company };
  return theftAlertRepository.list(queryString, baseFilter);
};

const getById = async (id, requester) => {
  const alert = await theftAlertRepository.findById(id);
  if (!alert) throw ApiError.notFound('Theft alert not found');

  if (!hasPermission(requester.role, 'theftAlert:read')) {
    throw ApiError.forbidden('You do not have permission to view this alert');
  }
  if (requester.role !== ROLES.SUPER_ADMIN && alert.company.toString() !== requester.company.toString()) {
    throw ApiError.forbidden('You do not have access to this alert');
  }
  return alert;
};

const updateStatus = async (id, { status, resolutionNotes }, requester) => {
  const alert = await theftAlertRepository.findById(id);
  if (!alert) throw ApiError.notFound('Theft alert not found');

  if (!hasPermission(requester.role, 'theftAlert:manage')) {
    throw ApiError.forbidden('You do not have permission to manage this alert');
  }
  if (requester.role !== ROLES.SUPER_ADMIN && alert.company.toString() !== requester.company.toString()) {
    throw ApiError.forbidden('You do not have access to this alert');
  }

  const allowed = ALLOWED_TRANSITIONS[alert.status] || [];
  if (!allowed.includes(status)) {
    throw ApiError.badRequest(`Cannot transition a '${alert.status}' alert to '${status}'`);
  }

  const update = { status };
  if (status === THEFT_ALERT_STATUSES.ACKNOWLEDGED) {
    update.acknowledgedBy = requester.id;
    update.acknowledgedAt = new Date();
  }
  if (status === THEFT_ALERT_STATUSES.RESOLVED || status === THEFT_ALERT_STATUSES.FALSE_POSITIVE) {
    update.resolvedBy = requester.id;
    update.resolvedAt = new Date();
    if (resolutionNotes) update.resolutionNotes = resolutionNotes;
  }

  return theftAlertRepository.updateById(id, update);
};

module.exports = { list, getById, updateStatus };
