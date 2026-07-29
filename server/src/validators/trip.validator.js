const Joi = require('joi');
const { objectId } = require('./common.validator');
const { TRIP_STATUS_VALUES } = require('../constants/tripManagement');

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
    driver: objectId(),
    status: Joi.string().valid(...TRIP_STATUS_VALUES),
    startTime: dateRange,
  }),
};

const idParam = {
  params: Joi.object({ id: objectId().required() }),
};

const vehicleIdParam = {
  params: Joi.object({ vehicleId: objectId().required() }),
};

module.exports = { list, idParam, vehicleIdParam };
