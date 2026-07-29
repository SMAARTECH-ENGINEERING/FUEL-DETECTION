const Vehicle = require('../models/vehicle.model');
const User = require('../models/user.model');
const Device = require('../models/device.model');
const subscriptionRepository = require('../repositories/subscription.repository');
const ApiError = require('../utils/ApiError');
const { ROLES } = require('../constants/roles');
const { VEHICLE_STATUSES } = require('../constants/vehicleStatus');
const { DEVICE_STATUSES } = require('../constants/deviceStatus');
const {
  PLAN_CATALOG,
  SUBSCRIPTION_STATUSES,
  TRIAL_PERIOD_DAYS,
  BLOCKING_STATUSES,
} = require('../constants/subscription');

const DAY_MS = 24 * 60 * 60 * 1000;

const RESOURCE_LIMIT_KEYS = { vehicle: 'maxVehicles', user: 'maxUsers', device: 'maxDevices' };

/**
 * Counts only resources that still count against a plan's limit — a
 * retired vehicle, deactivated user, or decommissioned device already
 * freed up its slot, same soft-delete convention each of those modules
 * already uses.
 */
const RESOURCE_COUNTERS = {
  vehicle: (companyId) => Vehicle.countDocuments({ company: companyId, status: { $ne: VEHICLE_STATUSES.RETIRED } }),
  user: (companyId) => User.countDocuments({ company: companyId, isActive: true }),
  device: (companyId) => Device.countDocuments({ company: companyId, status: { $ne: DEVICE_STATUSES.DECOMMISSIONED } }),
};

/** Called once, from company.service.js's create — a trial needs a real start date tied to actual signup. */
const createTrialSubscription = (companyId) =>
  subscriptionRepository.create({
    company: companyId,
    trialEndsAt: new Date(Date.now() + TRIAL_PERIOD_DAYS * DAY_MS),
  });

const resolveCompanyId = (source, requester) => {
  if (requester.role === ROLES.SUPER_ADMIN) {
    if (!source.company) throw ApiError.badRequest('company is required when accessing subscriptions as super_admin');
    return source.company;
  }
  if (!requester.company) throw ApiError.badRequest('You must create your company before accessing subscriptions');
  return requester.company;
};

const getPlans = () => PLAN_CATALOG;

const getMe = async (query, requester) => {
  const companyId = resolveCompanyId(query, requester);
  const subscription = await subscriptionRepository.findByCompany(companyId);
  if (!subscription) throw ApiError.notFound('No subscription found for this company');

  const limits = PLAN_CATALOG[subscription.plan];
  const [vehiclesUsed, usersUsed, devicesUsed] = await Promise.all([
    RESOURCE_COUNTERS.vehicle(companyId),
    RESOURCE_COUNTERS.user(companyId),
    RESOURCE_COUNTERS.device(companyId),
  ]);

  return {
    subscription,
    usage: {
      vehicles: { used: vehiclesUsed, limit: limits.maxVehicles },
      users: { used: usersUsed, limit: limits.maxUsers },
      devices: { used: devicesUsed, limit: limits.maxDevices },
    },
  };
};

const changePlan = async (payload, requester) => {
  const companyId = resolveCompanyId(payload, requester);
  if (!PLAN_CATALOG[payload.plan]) throw ApiError.badRequest('Unknown plan');

  // Downgrading is always allowed, even below current usage — the tighter
  // limit applies to the next create attempt, not retroactively to what a
  // company already has. Changing plans also lifts a past_due block back
  // to active, since choosing a plan is exactly how a company resolves that.
  const update = { plan: payload.plan, updatedBy: requester.id };
  const current = await subscriptionRepository.findByCompany(companyId);
  if (!current) throw ApiError.notFound('No subscription found for this company');
  if (BLOCKING_STATUSES.includes(current.status)) {
    update.status = SUBSCRIPTION_STATUSES.ACTIVE;
  }

  return subscriptionRepository.updateByCompany(companyId, update);
};

const cancel = async (payload, requester) => {
  const companyId = resolveCompanyId(payload, requester);
  const current = await subscriptionRepository.findByCompany(companyId);
  if (!current) throw ApiError.notFound('No subscription found for this company');
  if (current.status === SUBSCRIPTION_STATUSES.CANCELED) {
    throw ApiError.badRequest('Subscription is already canceled');
  }

  return subscriptionRepository.updateByCompany(companyId, {
    status: SUBSCRIPTION_STATUSES.CANCELED,
    canceledAt: new Date(),
    updatedBy: requester.id,
  });
};

/**
 * Called from vehicle.service.js/user.service.js/device.service.js's
 * create functions, right where they already resolve companyId — the one
 * touchpoint this module adds to three otherwise-untouched modules.
 */
const assertCanCreateResource = async (companyId, resourceType) => {
  const subscription = await subscriptionRepository.findByCompany(companyId);
  if (!subscription) return; // no subscription (e.g. legacy/edge-case data) — fail open, don't block on missing billing state

  if (BLOCKING_STATUSES.includes(subscription.status)) {
    throw ApiError.forbidden(
      `Your subscription is ${subscription.status}. Update your plan to continue adding ${resourceType}s.`
    );
  }

  const limit = PLAN_CATALOG[subscription.plan][RESOURCE_LIMIT_KEYS[resourceType]];
  if (limit === null) return; // unlimited on this plan

  const currentCount = await RESOURCE_COUNTERS[resourceType](companyId);
  if (currentCount >= limit) {
    throw ApiError.forbidden(
      `Plan limit reached: your ${subscription.plan} plan allows up to ${limit} ${resourceType}s. Upgrade your plan to add more.`
    );
  }
};

module.exports = {
  createTrialSubscription,
  getPlans,
  getMe,
  changePlan,
  cancel,
  assertCanCreateResource,
};
