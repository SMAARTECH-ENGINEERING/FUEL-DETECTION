const MAINTENANCE_TYPES = Object.freeze({
  OIL_CHANGE: 'oil_change',
  TIRE_ROTATION: 'tire_rotation',
  BRAKE_SERVICE: 'brake_service',
  BATTERY_REPLACEMENT: 'battery_replacement',
  INSPECTION: 'inspection',
  FILTER_REPLACEMENT: 'filter_replacement',
  COOLANT_FLUSH: 'coolant_flush',
  TRANSMISSION_SERVICE: 'transmission_service',
  OTHER: 'other',
});

const MAINTENANCE_TYPE_VALUES = Object.values(MAINTENANCE_TYPES);

const MAINTENANCE_SCHEDULE_STATUSES = Object.freeze({
  ACTIVE: 'active',
  INACTIVE: 'inactive',
});

const MAINTENANCE_SCHEDULE_STATUS_VALUES = Object.values(MAINTENANCE_SCHEDULE_STATUSES);

// Daily, same cadence rationale as Module 13's stale-trip cleanup — date-based
// due checks have no telemetry event to react to, so a scheduled sweep is the
// only way to notice time has passed.
const MAINTENANCE_DUE_CHECK_CRON = '0 6 * * *';

module.exports = {
  MAINTENANCE_TYPES,
  MAINTENANCE_TYPE_VALUES,
  MAINTENANCE_SCHEDULE_STATUSES,
  MAINTENANCE_SCHEDULE_STATUS_VALUES,
  MAINTENANCE_DUE_CHECK_CRON,
};
