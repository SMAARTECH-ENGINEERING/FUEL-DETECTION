// Mirrors server/src/constants/vehicleStatus.js and fuelType.js.
export const VEHICLE_STATUSES = {
  ACTIVE: 'active',
  MAINTENANCE: 'maintenance',
  INACTIVE: 'inactive',
  RETIRED: 'retired',
};

export const VEHICLE_STATUS_VALUES = Object.values(VEHICLE_STATUSES);

// Settable via the general update endpoint — 'retired' is exclusively
// reached via the dedicated retire/reactivate endpoints.
export const OPERATIONAL_STATUS_VALUES = [
  VEHICLE_STATUSES.ACTIVE,
  VEHICLE_STATUSES.MAINTENANCE,
  VEHICLE_STATUSES.INACTIVE,
];

export const FUEL_TYPES = {
  PETROL: 'petrol',
  DIESEL: 'diesel',
  CNG: 'cng',
  ELECTRIC: 'electric',
  HYBRID: 'hybrid',
};

export const FUEL_TYPE_VALUES = Object.values(FUEL_TYPES);
