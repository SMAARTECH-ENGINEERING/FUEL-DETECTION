const Joi = require('joi');
const { objectId } = require('./common.validator');
const { ALERT_TYPE_VALUES, ALERT_SEVERITY_VALUES, ALERT_STATUS_VALUES } = require('../constants/alert');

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
    vehicle: objectId(),
    type: Joi.string().valid(...ALERT_TYPE_VALUES),
    severity: Joi.string().valid(...ALERT_SEVERITY_VALUES),
    status: Joi.string().valid(...ALERT_STATUS_VALUES),
    createdAt: dateRange,
  }),
};

const idParam = {
  params: Joi.object({ id: objectId().required() }),
};

module.exports = { list, idParam };
