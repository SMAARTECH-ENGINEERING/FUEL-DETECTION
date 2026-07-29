/** Mirrors server/src/constants/driverStatus.js - keep in sync with the backend. */
export const DRIVER_STATUSES = {
  ACTIVE: 'active',
  ON_LEAVE: 'on_leave',
  SUSPENDED: 'suspended',
  TERMINATED: 'terminated',
};

export const DRIVER_STATUS_VALUES = Object.values(DRIVER_STATUSES);

export const DRIVER_STATUS_LABELS = {
  [DRIVER_STATUSES.ACTIVE]: 'Active',
  [DRIVER_STATUSES.ON_LEAVE]: 'On Leave',
  [DRIVER_STATUSES.SUSPENDED]: 'Suspended',
  [DRIVER_STATUSES.TERMINATED]: 'Terminated',
};

export const DRIVER_STATUS_COLORS = {
  [DRIVER_STATUSES.ACTIVE]: 'success',
  [DRIVER_STATUSES.ON_LEAVE]: 'warning',
  [DRIVER_STATUSES.SUSPENDED]: 'error',
  [DRIVER_STATUSES.TERMINATED]: 'default',
};
