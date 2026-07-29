const Subscription = require('../models/subscription.model');

const create = (data) => Subscription.create(data);

const findByCompany = (companyId) => Subscription.findOne({ company: companyId });

const updateByCompany = (companyId, update) =>
  Subscription.findOneAndUpdate({ company: companyId }, update, { new: true, runValidators: true });

const findExpiredTrials = (now) => Subscription.find({ status: 'trialing', trialEndsAt: { $lte: now } });

module.exports = { create, findByCompany, updateByCompany, findExpiredTrials };
