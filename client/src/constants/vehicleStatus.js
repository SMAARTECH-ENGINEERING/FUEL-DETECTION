/** Mirrors server/src/constants/vehicleStatus.js - keep in sync with the backend. */
export const VEHICLE_STATUSES = {
  ACTIVE: 'active',
  MAINTENANCE: 'maintenance',
  INACTIVE: 'inactive',
  RETIRED: 'retired',
};

export const VEHICLE_STATUS_VALUES = Object.values(VEHICLE_STATUSES);

// Settable via the generic edit form - 'retired' is only ever reached via the
// dedicated retire/reactivate actions, matching OPERATIONAL_STATUS_VALUES on the backend.
export const OPERATIONAL_STATUS_VALUES = [VEHICLE_STATUSES.ACTIVE, VEHICLE_STATUSES.MAINTENANCE, VEHICLE_STATUSES.INACTIVE];

export const VEHICLE_STATUS_LABELS = {
  [VEHICLE_STATUSES.ACTIVE]: 'Active',
  [VEHICLE_STATUSES.MAINTENANCE]: 'Maintenance',
  [VEHICLE_STATUSES.INACTIVE]: 'Inactive',
  [VEHICLE_STATUSES.RETIRED]: 'Retired',
};

export const VEHICLE_STATUS_COLORS = {
  [VEHICLE_STATUSES.ACTIVE]: 'success',
  [VEHICLE_STATUSES.MAINTENANCE]: 'warning',
  [VEHICLE_STATUSES.INACTIVE]: 'default',
  [VEHICLE_STATUSES.RETIRED]: 'error',
};
