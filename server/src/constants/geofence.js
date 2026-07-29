const GEOFENCE_TYPES = Object.freeze({
  CIRCLE: 'circle',
  POLYGON: 'polygon',
});

const GEOFENCE_TYPE_VALUES = Object.values(GEOFENCE_TYPES);

const GEOFENCE_APPLIES_TO = Object.freeze({
  ALL_VEHICLES: 'all_vehicles',
  SPECIFIC_VEHICLES: 'specific_vehicles',
});

const GEOFENCE_APPLIES_TO_VALUES = Object.values(GEOFENCE_APPLIES_TO);

const GEOFENCE_ALERT_ON = Object.freeze({
  ENTER: 'enter',
  EXIT: 'exit',
  BOTH: 'both',
});

const GEOFENCE_ALERT_ON_VALUES = Object.values(GEOFENCE_ALERT_ON);

const GEOFENCE_STATUSES = Object.freeze({
  ACTIVE: 'active',
  INACTIVE: 'inactive',
});

const GEOFENCE_STATUS_VALUES = Object.values(GEOFENCE_STATUSES);

const GEOFENCE_EVENT_TYPES = Object.freeze({
  ENTER: 'enter',
  EXIT: 'exit',
});

const GEOFENCE_EVENT_TYPE_VALUES = Object.values(GEOFENCE_EVENT_TYPES);

module.exports = {
  GEOFENCE_TYPES,
  GEOFENCE_TYPE_VALUES,
  GEOFENCE_APPLIES_TO,
  GEOFENCE_APPLIES_TO_VALUES,
  GEOFENCE_ALERT_ON,
  GEOFENCE_ALERT_ON_VALUES,
  GEOFENCE_STATUSES,
  GEOFENCE_STATUS_VALUES,
  GEOFENCE_EVENT_TYPES,
  GEOFENCE_EVENT_TYPE_VALUES,
};
