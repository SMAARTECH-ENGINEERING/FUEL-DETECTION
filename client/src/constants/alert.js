/** Mirrors server/src/constants/alert.js. */
export const ALERT_TYPES = {
  THEFT: 'theft',
  GEOFENCE: 'geofence',
  MAINTENANCE: 'maintenance',
};

export const ALERT_TYPE_VALUES = Object.values(ALERT_TYPES);

export const ALERT_TYPE_LABELS = {
  [ALERT_TYPES.THEFT]: 'Fuel theft',
  [ALERT_TYPES.GEOFENCE]: 'Geofence',
  [ALERT_TYPES.MAINTENANCE]: 'Maintenance',
};

export const ALERT_SEVERITIES = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
};

export const ALERT_SEVERITY_VALUES = Object.values(ALERT_SEVERITIES);

export const ALERT_SEVERITY_LABELS = {
  [ALERT_SEVERITIES.LOW]: 'Low',
  [ALERT_SEVERITIES.MEDIUM]: 'Medium',
  [ALERT_SEVERITIES.HIGH]: 'High',
};

export const ALERT_SEVERITY_COLORS = {
  [ALERT_SEVERITIES.LOW]: 'default',
  [ALERT_SEVERITIES.MEDIUM]: 'warning',
  [ALERT_SEVERITIES.HIGH]: 'error',
};

export const ALERT_STATUSES = {
  UNREAD: 'unread',
  READ: 'read',
  DISMISSED: 'dismissed',
};

export const ALERT_STATUS_VALUES = Object.values(ALERT_STATUSES);

export const ALERT_STATUS_LABELS = {
  [ALERT_STATUSES.UNREAD]: 'Unread',
  [ALERT_STATUSES.READ]: 'Read',
  [ALERT_STATUSES.DISMISSED]: 'Dismissed',
};
