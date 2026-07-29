const SUBSCRIPTION_PLANS = Object.freeze({
  TRIAL: 'trial',
  BASIC: 'basic',
  PRO: 'pro',
  ENTERPRISE: 'enterprise',
});

const SUBSCRIPTION_PLAN_VALUES = Object.values(SUBSCRIPTION_PLANS);

module.exports = { SUBSCRIPTION_PLANS, SUBSCRIPTION_PLAN_VALUES };
