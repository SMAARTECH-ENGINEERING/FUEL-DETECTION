// Mirrors server/src/constants/geofence.js.
export const GEOFENCE_TYPES = {
  CIRCLE: 'circle',
  POLYGON: 'polygon',
};

export const GEOFENCE_TYPE_VALUES = Object.values(GEOFENCE_TYPES);

export const GEOFENCE_STATUSES = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
};

export const GEOFENCE_APPLIES_TO = {
  ALL_VEHICLES: 'all_vehicles',
  SPECIFIC_VEHICLES: 'specific_vehicles',
};

export const GEOFENCE_APPLIES_TO_VALUES = Object.values(GEOFENCE_APPLIES_TO);

export const GEOFENCE_ALERT_ON = {
  ENTER: 'enter',
  EXIT: 'exit',
  BOTH: 'both',
};

export const GEOFENCE_ALERT_ON_VALUES = Object.values(GEOFENCE_ALERT_ON);
