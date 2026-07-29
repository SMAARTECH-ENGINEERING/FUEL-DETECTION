/**
 * Base resource paths - mirrors server/src/routes/index.js exactly.
 * Feature modules build their specific endpoints (e.g. `${VEHICLES}/${id}`) on top of these.
 */
export const ENDPOINTS = {
  HEALTH: '/health',
  AUTH: '/auth',
  ROLES: '/roles',
  COMPANIES: '/companies',
  USERS: '/users',
  DRIVERS: '/drivers',
  VEHICLES: '/vehicles',
  DEVICES: '/devices',
  TELEMETRY: '/telemetry',
  GPS: '/gps',
  FUEL: '/fuel',
  THEFT_ALERTS: '/theft-alerts',
  TRIPS: '/trips',
  ALERTS: '/alerts',
  NOTIFICATIONS: '/notifications',
  GEOFENCES: '/geofences',
  MAINTENANCE: '/maintenance',
  REPORTS: '/reports',
  DASHBOARD: '/dashboard',
  PREDICTIONS: '/predictions',
  SETTINGS: '/settings',
  AUDIT_LOGS: '/audit-logs',
  SUBSCRIPTIONS: '/subscriptions',
};
