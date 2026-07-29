const Joi = require('joi');
const { objectId } = require('./common.validator');
const { THEFT_ALERT_SEVERITY_VALUES, THEFT_ALERT_STATUS_VALUES } = require('../constants/theftAlert');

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
    severity: Joi.string().valid(...THEFT_ALERT_SEVERITY_VALUES),
    status: Joi.string().valid(...THEFT_ALERT_STATUS_VALUES),
    detectedAt: dateRange,
  }),
};

const idParam = {
  params: Joi.object({ id: objectId().required() }),
};

const updateStatus = {
  params: Joi.object({ id: objectId().required() }),
  body: Joi.object({
    status: Joi.string()
      .valid('acknowledged', 'resolved', 'false_positive')
      .required(),
    resolutionNotes: Joi.string().trim().max(1000).allow('', null),
  }),
};

module.exports = { list, idParam, updateStatus };
