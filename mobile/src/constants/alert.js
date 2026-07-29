// Mirrors server/src/constants/alert.js. Note the master spec lists more
// alert categories (overspeed, engine idle, device offline, low fuel) than
// the backend actually produces today — only theft/geofence/maintenance
// exist as real alert-emitting sources, so those are the only `type`
// values this app filters/displays. See README "Known items".
export const ALERT_TYPES = {
  THEFT: 'theft',
  GEOFENCE: 'geofence',
  MAINTENANCE: 'maintenance',
};

export const ALERT_TYPE_VALUES = Object.values(ALERT_TYPES);

export const ALERT_SEVERITIES = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
};

export const ALERT_SEVERITY_VALUES = Object.values(ALERT_SEVERITIES);

export const ALERT_STATUSES = {
  UNREAD: 'unread',
  READ: 'read',
  DISMISSED: 'dismissed',
};

export const ALERT_STATUS_VALUES = Object.values(ALERT_STATUSES);
