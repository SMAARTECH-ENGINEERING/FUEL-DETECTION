const Joi = require('joi');
const { objectId } = require('./common.validator');
const { FUEL_EVENT_TYPE_VALUES } = require('../constants/fuelMonitoring');

const dateRange = Joi.object({
  gte: Joi.date(),
  gt: Joi.date(),
  lte: Joi.date(),
  lt: Joi.date(),
});

const vehicleIdParam = {
  params: Joi.object({ vehicleId: objectId().required() }),
};

const history = {
  params: Joi.object({ vehicleId: objectId().required() }),
  query: Joi.object({
    page: Joi.number().integer().min(1),
    limit: Joi.number().integer().min(1).max(100),
    sort: Joi.string().max(200),
    timestamp: dateRange,
  }),
};

const events = {
  params: Joi.object({ vehicleId: objectId().required() }),
  query: Joi.object({
    page: Joi.number().integer().min(1),
    limit: Joi.number().integer().min(1).max(100),
    sort: Joi.string().max(200),
    type: Joi.string().valid(...FUEL_EVENT_TYPE_VALUES),
    currentTimestamp: dateRange,
  }),
};

const consumption = {
  params: Joi.object({ vehicleId: objectId().required() }),
  query: Joi.object({
    timestamp: dateRange,
  }),
};

module.exports = { vehicleIdParam, history, events, consumption };
