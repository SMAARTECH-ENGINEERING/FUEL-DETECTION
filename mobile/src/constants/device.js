// Mirrors server/src/constants/deviceType.js and deviceStatus.js.
export const DEVICE_TYPES = {
  GPS_TRACKER: 'gps_tracker',
  FUEL_SENSOR: 'fuel_sensor',
  COMBINED: 'combined',
  OBD_DONGLE: 'obd_dongle',
};

export const DEVICE_TYPE_VALUES = Object.values(DEVICE_TYPES);

export const DEVICE_STATUSES = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  MAINTENANCE: 'maintenance',
  FAULTY: 'faulty',
  DECOMMISSIONED: 'decommissioned',
};

export const DEVICE_STATUS_VALUES = Object.values(DEVICE_STATUSES);

// Settable via the general update endpoint — 'decommissioned' is exclusively
// reached via the dedicated decommission/reactivate endpoints.
export const OPERATIONAL_STATUS_VALUES = [
  DEVICE_STATUSES.ACTIVE,
  DEVICE_STATUSES.INACTIVE,
  DEVICE_STATUSES.MAINTENANCE,
  DEVICE_STATUSES.FAULTY,
];
