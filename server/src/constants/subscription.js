const SUBSCRIPTION_PLANS = Object.freeze({
  FREE: 'free',
  STARTER: 'starter',
  PROFESSIONAL: 'professional',
  ENTERPRISE: 'enterprise',
});

const SUBSCRIPTION_PLAN_VALUES = Object.values(SUBSCRIPTION_PLANS);

const SUBSCRIPTION_STATUSES = Object.freeze({
  TRIALING: 'trialing',
  ACTIVE: 'active',
  PAST_DUE: 'past_due',
  CANCELED: 'canceled',
});

const SUBSCRIPTION_STATUS_VALUES = Object.values(SUBSCRIPTION_STATUSES);

// The plan catalog: limits (null = unlimited) and informational pricing —
// not DB-managed. Changing tiers is a product decision, not a per-company
// setting (unlike Module 21's Settings, which really is per-company
// configuration), so this stays a hardcoded constant like ROLES or
// VEHICLE_STATUSES.
const PLAN_CATALOG = Object.freeze({
  [SUBSCRIPTION_PLANS.FREE]: {
    name: 'Free',
    maxVehicles: 5,
    maxUsers: 5,
    maxDevices: 5,
    priceMonthly: 0,
  },
  [SUBSCRIPTION_PLANS.STARTER]: {
    name: 'Starter',
    maxVehicles: 15,
    maxUsers: 10,
    maxDevices: 15,
    priceMonthly: 29,
  },
  [SUBSCRIPTION_PLANS.PROFESSIONAL]: {
    name: 'Professional',
    maxVehicles: 75,
    maxUsers: 30,
    maxDevices: 75,
    priceMonthly: 99,
  },
  [SUBSCRIPTION_PLANS.ENTERPRISE]: {
    name: 'Enterprise',
    maxVehicles: null,
    maxUsers: null,
    maxDevices: null,
    priceMonthly: 299,
  },
});

const TRIAL_PERIOD_DAYS = 14;

// Daily, same cadence family as Module 13's stale-trip cleanup and Module
// 17's maintenance due-check — a scheduled sweep is the only way to notice
// a trial's end date has passed, since no request naturally triggers it.
const TRIAL_EXPIRATION_CHECK_CRON = '0 3 * * *';

// Statuses that block ALL new resource creation outright, regardless of
// numeric usage — a canceled or past-due company shouldn't keep growing.
const BLOCKING_STATUSES = [SUBSCRIPTION_STATUSES.PAST_DUE, SUBSCRIPTION_STATUSES.CANCELED];

module.exports = {
  SUBSCRIPTION_PLANS,
  SUBSCRIPTION_PLAN_VALUES,
  SUBSCRIPTION_STATUSES,
  SUBSCRIPTION_STATUS_VALUES,
  PLAN_CATALOG,
  TRIAL_PERIOD_DAYS,
  TRIAL_EXPIRATION_CHECK_CRON,
  BLOCKING_STATUSES,
};
