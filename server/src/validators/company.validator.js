const Joi = require('joi');
const { objectId } = require('./common.validator');
const { SUBSCRIPTION_PLAN_VALUES } = require('../constants/subscriptionPlans');

const addressSchema = Joi.object({
  street: Joi.string().trim().max(200).allow('', null),
  city: Joi.string().trim().max(100).allow('', null),
  state: Joi.string().trim().max(100).allow('', null),
  country: Joi.string().trim().max(100).allow('', null),
  postalCode: Joi.string().trim().max(20).allow('', null),
});

const create = {
  body: Joi.object({
    name: Joi.string().trim().min(2).max(150).required(),
    email: Joi.string().trim().email().required(),
    phone: Joi.string().trim().max(20).allow('', null),
    registrationNumber: Joi.string().trim().max(50).allow('', null),
    industry: Joi.string().trim().max(100).allow('', null),
    address: addressSchema,
  }),
};

const idParam = {
  params: Joi.object({ id: objectId().required() }),
};

const update = {
  params: Joi.object({ id: objectId().required() }),
  body: Joi.object({
    name: Joi.string().trim().min(2).max(150),
    email: Joi.string().trim().email(),
    phone: Joi.string().trim().max(20).allow('', null),
    registrationNumber: Joi.string().trim().max(50).allow('', null),
    industry: Joi.string().trim().max(100).allow('', null),
    address: addressSchema,
    isActive: Joi.boolean(),
    subscriptionPlan: Joi.string().valid(...SUBSCRIPTION_PLAN_VALUES),
  }).min(1),
};

const list = {
  query: Joi.object({
    page: Joi.number().integer().min(1),
    limit: Joi.number().integer().min(1).max(100),
    sort: Joi.string().max(200),
    fields: Joi.string().max(200),
    search: Joi.string().trim().max(100),
    isActive: Joi.boolean(),
    subscriptionPlan: Joi.string().valid(...SUBSCRIPTION_PLAN_VALUES),
  }),
};

module.exports = { create, update, idParam, list };
