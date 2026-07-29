// Extensible by design: future modules (Geofence, Maintenance, ...) add their
// own type/sourceModel here and start emitting their own event for
// alert.service.js to subscribe to — this file changes, the rest of the
// module's logic doesn't.
const ALERT_TYPES = Object.freeze({
  THEFT: 'theft',
  // Added in Module 16 — the first real proof of this file's extensibility
  // promise: a new alert source plugs in here without alert.service.js's
  // core list/read/dismiss logic changing at all.
  GEOFENCE: 'geofence',
  // Added in Module 17 — the second proof, and this time the source model
  // (MaintenanceSchedule) is the due/overdue record itself, with no
  // intermediate event-log collection at all (unlike GeofenceEvent).
  MAINTENANCE: 'maintenance',
});

const ALERT_TYPE_VALUES = Object.values(ALERT_TYPES);

const ALERT_SOURCE_MODELS = Object.freeze({
  THEFT_ALERT: 'TheftAlert',
  GEOFENCE_EVENT: 'GeofenceEvent',
  MAINTENANCE_SCHEDULE: 'MaintenanceSchedule',
});

const ALERT_SOURCE_MODEL_VALUES = Object.values(ALERT_SOURCE_MODELS);

const ALERT_SEVERITIES = Object.freeze({
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
});

const ALERT_SEVERITY_VALUES = Object.values(ALERT_SEVERITIES);

// Shared team inbox state ("has anyone seen this"), not a per-user read
// receipt — a deliberate simplification for this system's scale.
const ALERT_STATUSES = Object.freeze({
  UNREAD: 'unread',
  READ: 'read',
  DISMISSED: 'dismissed',
});

const ALERT_STATUS_VALUES = Object.values(ALERT_STATUSES);

module.exports = {
  ALERT_TYPES,
  ALERT_TYPE_VALUES,
  ALERT_SOURCE_MODELS,
  ALERT_SOURCE_MODEL_VALUES,
  ALERT_SEVERITIES,
  ALERT_SEVERITY_VALUES,
  ALERT_STATUSES,
  ALERT_STATUS_VALUES,
};
