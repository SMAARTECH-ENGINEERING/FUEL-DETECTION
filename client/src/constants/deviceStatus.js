/** Mirrors server/src/constants/deviceStatus.js - keep in sync with the backend. */
export const DEVICE_STATUSES = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  MAINTENANCE: 'maintenance',
  FAULTY: 'faulty',
  DECOMMISSIONED: 'decommissioned',
};

export const DEVICE_STATUS_VALUES = Object.values(DEVICE_STATUSES);

// Settable via the generic edit form - 'decommissioned' is only ever reached via
// the dedicated decommission/reactivate actions, matching OPERATIONAL_STATUS_VALUES on the backend.
export const OPERATIONAL_STATUS_VALUES = [
  DEVICE_STATUSES.ACTIVE,
  DEVICE_STATUSES.INACTIVE,
  DEVICE_STATUSES.MAINTENANCE,
  DEVICE_STATUSES.FAULTY,
];

export const DEVICE_STATUS_LABELS = {
  [DEVICE_STATUSES.ACTIVE]: 'Active',
  [DEVICE_STATUSES.INACTIVE]: 'Inactive',
  [DEVICE_STATUSES.MAINTENANCE]: 'Maintenance',
  [DEVICE_STATUSES.FAULTY]: 'Faulty',
  [DEVICE_STATUSES.DECOMMISSIONED]: 'Decommissioned',
};

export const DEVICE_STATUS_COLORS = {
  [DEVICE_STATUSES.ACTIVE]: 'success',
  [DEVICE_STATUSES.INACTIVE]: 'default',
  [DEVICE_STATUSES.MAINTENANCE]: 'warning',
  [DEVICE_STATUSES.FAULTY]: 'error',
  [DEVICE_STATUSES.DECOMMISSIONED]: 'default',
};
