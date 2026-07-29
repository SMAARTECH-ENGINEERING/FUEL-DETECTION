const Joi = require('joi');
const { objectId } = require('./common.validator');
const { AUDIT_ACTION_VALUES } = require('../constants/auditLog');

const dateRange = Joi.object({
  gte: Joi.date(),
  gt: Joi.date(),
  lte: Joi.date(),
  lt: Joi.date(),
});

const list = {
  query: Joi.object({
    page: Joi.number().integer().min(1),
    limit: Joi.number().integer().min(1).max(100),
    sort: Joi.string().max(200),
    company: objectId(),
    user: objectId(),
    resource: Joi.string().max(100),
    action: Joi.string().valid(...AUDIT_ACTION_VALUES),
    createdAt: dateRange,
  }),
};

const idParam = {
  params: Joi.object({ id: objectId().required() }),
};

module.exports = { list, idParam };
