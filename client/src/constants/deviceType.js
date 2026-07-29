/** Mirrors server/src/constants/deviceType.js - keep in sync with the backend. */
export const DEVICE_TYPES = {
  GPS_TRACKER: 'gps_tracker',
  FUEL_SENSOR: 'fuel_sensor',
  COMBINED: 'combined',
  OBD_DONGLE: 'obd_dongle',
};

export const DEVICE_TYPE_VALUES = Object.values(DEVICE_TYPES);

export const DEVICE_TYPE_LABELS = {
  [DEVICE_TYPES.GPS_TRACKER]: 'GPS Tracker',
  [DEVICE_TYPES.FUEL_SENSOR]: 'Fuel Sensor',
  [DEVICE_TYPES.COMBINED]: 'Combined',
  [DEVICE_TYPES.OBD_DONGLE]: 'OBD Dongle',
};
