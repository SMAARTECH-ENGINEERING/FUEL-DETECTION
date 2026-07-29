const DEVICE_TYPES = Object.freeze({
  GPS_TRACKER: 'gps_tracker',
  FUEL_SENSOR: 'fuel_sensor',
  COMBINED: 'combined',
  OBD_DONGLE: 'obd_dongle',
});

const DEVICE_TYPE_VALUES = Object.values(DEVICE_TYPES);

module.exports = { DEVICE_TYPES, DEVICE_TYPE_VALUES };
