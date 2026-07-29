const Joi = require('joi');
const { objectId } = require('./common.validator');
const { ROLES, ROLE_VALUES } = require('../constants/roles');

const MANAGEABLE_ROLES = [ROLES.FLEET_MANAGER, ROLES.DRIVER, ROLES.VIEWER];

const create = {
  body: Joi.object({
    name: Joi.string().trim().min(2).max(100).required(),
    email: Joi.string().trim().email().required(),
    role: Joi.string()
      .valid(...MANAGEABLE_ROLES)
      .required(),
    phone: Joi.string().trim().max(20).allow('', null),
    company: objectId(),
  }),
};

const idParam = {
  params: Joi.object({ id: objectId().required() }),
};

const update = {
  params: Joi.object({ id: objectId().required() }),
  body: Joi.object({
    name: Joi.string().trim().min(2).max(100),
    phone: Joi.string().trim().max(20).allow('', null),
    role: Joi.string().valid(...MANAGEABLE_ROLES),
    isActive: Joi.boolean(),
  }).min(1),
};

const list = {
  query: Joi.object({
    page: Joi.number().integer().min(1),
    limit: Joi.number().integer().min(1).max(100),
    sort: Joi.string().max(200),
    fields: Joi.string().max(200),
    search: Joi.string().trim().max(100),
    role: Joi.string().valid(...ROLE_VALUES),
    isActive: Joi.boolean(),
    company: objectId(),
  }),
};

module.exports = { create, idParam, update, list };
