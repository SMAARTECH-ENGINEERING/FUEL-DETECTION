const Joi = require('joi');
const { objectId } = require('./common.validator');
const { SUBSCRIPTION_PLAN_VALUES } = require('../constants/subscription');

const withCompany = {
  query: Joi.object({ company: objectId() }),
};

const changePlan = {
  body: Joi.object({
    company: objectId(),
    plan: Joi.string()
      .valid(...SUBSCRIPTION_PLAN_VALUES)
      .required(),
  }),
};

const cancel = {
  body: Joi.object({
    company: objectId(),
  }),
};

const listBillingHistory = {
  query: Joi.object({
    page: Joi.number().integer().min(1),
    limit: Joi.number().integer().min(1).max(100),
    sort: Joi.string().max(200),
    search: Joi.string().trim().max(100),
    company: objectId(),
  }),
};

const recordBillingHistory = {
  body: Joi.object({
    company: objectId(),
    plan: Joi.string()
      .valid(...SUBSCRIPTION_PLAN_VALUES)
      .required(),
    amount: Joi.number().min(0).required(),
    currency: Joi.string().trim().length(3),
    description: Joi.string().trim().max(300),
    billedAt: Joi.date(),
  }),
};

module.exports = { withCompany, changePlan, cancel, listBillingHistory, recordBillingHistory };
