const cron = require('node-cron');
const subscriptionRepository = require('../repositories/subscription.repository');
const logger = require('../config/logger');
const { SUBSCRIPTION_STATUSES, TRIAL_EXPIRATION_CHECK_CRON } = require('../constants/subscription');

/**
 * Moves expired trials to past_due (a grace period, not an immediate
 * cancellation) — a company gets a chance to pick a plan before losing
 * access to creating new resources. Nothing else about the account changes.
 */
const runTrialExpirationCheck = async () => {
  try {
    const expiredTrials = await subscriptionRepository.findExpiredTrials(new Date());

    await Promise.all(
      expiredTrials.map((subscription) =>
        subscriptionRepository.updateByCompany(subscription.company, { status: SUBSCRIPTION_STATUSES.PAST_DUE })
      )
    );

    if (expiredTrials.length > 0) {
      logger.info(`Trial expiration check: moved ${expiredTrials.length} subscription(s) to past_due`);
    }
  } catch (err) {
    logger.error(`Trial expiration check failed: ${err.message}`);
  }
};

/**
 * Registers the actual cron.schedule() timer. Deliberately NOT called at
 * module load time — same reasoning as the two prior cron jobs (Modules 13
 * and 17): avoids a real OS-level timer becoming a Jest "open handle" just
 * from requiring this module in tests. Call this only from server.js's startup.
 */
const scheduleTrialExpirationCheck = () => {
  cron.schedule(TRIAL_EXPIRATION_CHECK_CRON, runTrialExpirationCheck);
  logger.info(`Trial expiration check job scheduled: ${TRIAL_EXPIRATION_CHECK_CRON}`);
};

module.exports = { scheduleTrialExpirationCheck, runTrialExpirationCheck };
