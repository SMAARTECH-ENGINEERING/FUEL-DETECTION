/** Mirrors server/src/constants/tripManagement.js's TRIP_STATUSES. */
export const TRIP_STATUSES = {
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
};

export const TRIP_STATUS_VALUES = Object.values(TRIP_STATUSES);

export const TRIP_STATUS_LABELS = {
  [TRIP_STATUSES.IN_PROGRESS]: 'In progress',
  [TRIP_STATUSES.COMPLETED]: 'Completed',
};

export const TRIP_STATUS_COLORS = {
  [TRIP_STATUSES.IN_PROGRESS]: 'info',
  [TRIP_STATUSES.COMPLETED]: 'success',
};
