const cron = require('node-cron');
const maintenanceScheduleRepository = require('../repositories/maintenanceSchedule.repository');
const eventBus = require('../utils/eventBus');
const logger = require('../config/logger');
const { MAINTENANCE_DUE_CHECK_CRON } = require('../constants/maintenance');

/**
 * Date-based maintenance due-detection has no telemetry event to react to —
 * time simply passes — so this is the second real node-cron job (after
 * Module 13's stale-trip cleanup): a daily sweep for schedules whose
 * nextDueDate has arrived and haven't already been flagged this cycle.
 * Distance-based schedules are handled separately, by
 * maintenanceSchedule.service.js's 'telemetry:odometer' listener.
 */
const runMaintenanceDueCheck = async () => {
  try {
    const dueSchedules = await maintenanceScheduleRepository.findDueDateBasedNotYetAlerted(new Date());

    await Promise.all(
      dueSchedules.map(async (schedule) => {
        const updated = await maintenanceScheduleRepository.updateById(schedule._id, { dueAlertedAt: new Date() });
        await eventBus.emitAsync('maintenance:due', updated.toObject());
      })
    );

    if (dueSchedules.length > 0) {
      logger.info(`Maintenance due check: flagged ${dueSchedules.length} schedule(s) as due`);
    }
  } catch (err) {
    logger.error(`Maintenance due check failed: ${err.message}`);
  }
};

/**
 * Registers the actual cron.schedule() timer. Deliberately NOT called at
 * module load time — same reasoning as scheduleStaleTripCleanup: avoids a
 * real OS-level timer becoming a Jest "open handle" just from requiring this
 * module in tests. Call this only from server.js's startup.
 */
const scheduleMaintenanceDueCheck = () => {
  cron.schedule(MAINTENANCE_DUE_CHECK_CRON, runMaintenanceDueCheck);
  logger.info(`Maintenance due check job scheduled: ${MAINTENANCE_DUE_CHECK_CRON}`);
};

module.exports = { scheduleMaintenanceDueCheck, runMaintenanceDueCheck };
