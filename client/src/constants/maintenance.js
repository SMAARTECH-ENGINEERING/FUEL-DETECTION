/** Mirrors server/src/constants/maintenance.js. */
export const MAINTENANCE_TYPES = {
  OIL_CHANGE: 'oil_change',
  TIRE_ROTATION: 'tire_rotation',
  BRAKE_SERVICE: 'brake_service',
  BATTERY_REPLACEMENT: 'battery_replacement',
  INSPECTION: 'inspection',
  FILTER_REPLACEMENT: 'filter_replacement',
  COOLANT_FLUSH: 'coolant_flush',
  TRANSMISSION_SERVICE: 'transmission_service',
  OTHER: 'other',
};

export const MAINTENANCE_TYPE_VALUES = Object.values(MAINTENANCE_TYPES);

export const MAINTENANCE_TYPE_LABELS = {
  [MAINTENANCE_TYPES.OIL_CHANGE]: 'Oil change',
  [MAINTENANCE_TYPES.TIRE_ROTATION]: 'Tire rotation',
  [MAINTENANCE_TYPES.BRAKE_SERVICE]: 'Brake service',
  [MAINTENANCE_TYPES.BATTERY_REPLACEMENT]: 'Battery replacement',
  [MAINTENANCE_TYPES.INSPECTION]: 'Inspection',
  [MAINTENANCE_TYPES.FILTER_REPLACEMENT]: 'Filter replacement',
  [MAINTENANCE_TYPES.COOLANT_FLUSH]: 'Coolant flush',
  [MAINTENANCE_TYPES.TRANSMISSION_SERVICE]: 'Transmission service',
  [MAINTENANCE_TYPES.OTHER]: 'Other',
};

export const MAINTENANCE_SCHEDULE_STATUSES = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
};

export const MAINTENANCE_SCHEDULE_STATUS_COLORS = {
  [MAINTENANCE_SCHEDULE_STATUSES.ACTIVE]: 'success',
  [MAINTENANCE_SCHEDULE_STATUSES.INACTIVE]: 'default',
};
