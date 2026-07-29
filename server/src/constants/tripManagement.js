const TRIP_STATUSES = Object.freeze({
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
});

const TRIP_STATUS_VALUES = Object.values(TRIP_STATUSES);

// Below this, a reading counts as "stationary" rather than "driving".
const MOVING_SPEED_THRESHOLD_KMH = 5;

// A trip only ends once stationary for this long — avoids fragmenting one
// real trip into many at every red light / stop sign.
const TRIP_END_INACTIVITY_MINUTES = 5;

// Safety valve for devices that stop reporting entirely after parking
// (dead battery, etc.) — handled by a node-cron job, not the event-driven
// path, since no later reading may ever arrive to trigger it.
const STALE_TRIP_CLEANUP_HOURS = 2;
const STALE_TRIP_CLEANUP_CRON = '*/15 * * * *';

module.exports = {
  TRIP_STATUSES,
  TRIP_STATUS_VALUES,
  MOVING_SPEED_THRESHOLD_KMH,
  TRIP_END_INACTIVITY_MINUTES,
  STALE_TRIP_CLEANUP_HOURS,
  STALE_TRIP_CLEANUP_CRON,
};
