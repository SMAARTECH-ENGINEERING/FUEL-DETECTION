const RESOURCES = Object.freeze({
  COMPANY: 'company',
  USER: 'user',
  DRIVER: 'driver',
  VEHICLE: 'vehicle',
  DEVICE: 'device',
  TELEMETRY: 'telemetry',
  GPS: 'gps',
  FUEL: 'fuel',
  THEFT_ALERT: 'theftAlert',
  TRIP: 'trip',
  ALERT: 'alert',
  NOTIFICATION: 'notification',
  GEOFENCE: 'geofence',
  MAINTENANCE: 'maintenance',
  REPORT: 'report',
  DASHBOARD: 'dashboard',
  PREDICTION: 'prediction',
  SETTING: 'setting',
  AUDIT_LOG: 'auditLog',
  SUBSCRIPTION: 'subscription',
});

const ACTIONS = Object.freeze({
  CREATE: 'create',
  READ: 'read',
  UPDATE: 'update',
  DELETE: 'delete',
  MANAGE: 'manage', // implies create + read + update + delete for the resource
});

const perm = (resource, action) => `${resource}:${action}`;

const WILDCARD = '*';

module.exports = { RESOURCES, ACTIONS, perm, WILDCARD };
