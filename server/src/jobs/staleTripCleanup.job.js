const cron = require('node-cron');
const tripRepository = require('../repositories/trip.repository');
const tripService = require('../services/trip.service');
const logger = require('../config/logger');
const { STALE_TRIP_CLEANUP_HOURS, STALE_TRIP_CLEANUP_CRON } = require('../constants/tripManagement');

/**
 * Force-closes any 'in_progress' trip whose vehicle hasn't reported any
 * telemetry in STALE_TRIP_CLEANUP_HOURS — the safety valve for devices that
 * stop reporting entirely after parking (dead battery, etc.), which the
 * normal event-driven trip-end path can never catch since no later reading
 * ever arrives to trigger it.
 */
const runStaleTripCleanup = async () => {
  try {
    const cutoff = new Date(Date.now() - STALE_TRIP_CLEANUP_HOURS * 60 * 60 * 1000);
    const staleTrips = await tripRepository.findStaleInProgress(cutoff);

    await Promise.all(staleTrips.map((trip) => tripService.forceCompleteStaleTrip(trip)));

    if (staleTrips.length > 0) {
      logger.info(`Stale trip cleanup: force-closed ${staleTrips.length} trip(s)`);
    }
  } catch (err) {
    logger.error(`Stale trip cleanup failed: ${err.message}`);
  }
};

/**
 * Registers the actual cron.schedule() timer. Deliberately NOT called at
 * module load time (unlike the eventBus listeners in fuelEvent/theftAlert/
 * trip services) — cron.schedule() creates a real OS-level timer, which
 * would show up as a Jest "open handle" if it were registered merely by
 * requiring this module in tests. Call this only from server.js's startup.
 */
const scheduleStaleTripCleanup = () => {
  cron.schedule(STALE_TRIP_CLEANUP_CRON, runStaleTripCleanup);
  logger.info(`Stale trip cleanup job scheduled: ${STALE_TRIP_CLEANUP_CRON}`);
};

module.exports = { scheduleStaleTripCleanup, runStaleTripCleanup };
