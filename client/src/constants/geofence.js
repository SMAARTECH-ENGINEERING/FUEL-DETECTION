/** Mirrors server/src/constants/geofence.js. */
export const GEOFENCE_TYPES = {
  CIRCLE: 'circle',
  POLYGON: 'polygon',
};

export const GEOFENCE_TYPE_VALUES = Object.values(GEOFENCE_TYPES);

export const GEOFENCE_TYPE_LABELS = {
  [GEOFENCE_TYPES.CIRCLE]: 'Circle',
  [GEOFENCE_TYPES.POLYGON]: 'Polygon',
};

export const GEOFENCE_APPLIES_TO = {
  ALL_VEHICLES: 'all_vehicles',
  SPECIFIC_VEHICLES: 'specific_vehicles',
};

export const GEOFENCE_APPLIES_TO_VALUES = Object.values(GEOFENCE_APPLIES_TO);

export const GEOFENCE_APPLIES_TO_LABELS = {
  [GEOFENCE_APPLIES_TO.ALL_VEHICLES]: 'All vehicles',
  [GEOFENCE_APPLIES_TO.SPECIFIC_VEHICLES]: 'Specific vehicles',
};

export const GEOFENCE_ALERT_ON = {
  ENTER: 'enter',
  EXIT: 'exit',
  BOTH: 'both',
};

export const GEOFENCE_ALERT_ON_VALUES = Object.values(GEOFENCE_ALERT_ON);

export const GEOFENCE_ALERT_ON_LABELS = {
  [GEOFENCE_ALERT_ON.ENTER]: 'On enter',
  [GEOFENCE_ALERT_ON.EXIT]: 'On exit',
  [GEOFENCE_ALERT_ON.BOTH]: 'On enter and exit',
};

export const GEOFENCE_STATUSES = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
};

export const GEOFENCE_STATUS_VALUES = Object.values(GEOFENCE_STATUSES);

export const GEOFENCE_STATUS_LABELS = {
  [GEOFENCE_STATUSES.ACTIVE]: 'Active',
  [GEOFENCE_STATUSES.INACTIVE]: 'Inactive',
};

export const GEOFENCE_STATUS_COLORS = {
  [GEOFENCE_STATUSES.ACTIVE]: 'success',
  [GEOFENCE_STATUSES.INACTIVE]: 'default',
};

export const GEOFENCE_EVENT_TYPE_LABELS = {
  enter: 'Enter',
  exit: 'Exit',
};

export const GEOFENCE_EVENT_TYPE_COLORS = {
  enter: 'success',
  exit: 'warning',
};
