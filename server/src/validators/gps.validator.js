const Joi = require('joi');
const { objectId } = require('./common.validator');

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

module.exports = { vehicleIdParam, history };
