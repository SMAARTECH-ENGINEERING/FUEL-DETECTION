const Joi = require('joi');
const { objectId } = require('./common.validator');
const { MAX_FUEL_FORECAST_DAYS } = require('../constants/prediction');

const vehicleIdParam = {
  params: Joi.object({ vehicleId: objectId().required() }),
};

const fuelForecast = {
  params: Joi.object({ vehicleId: objectId().required() }),
  query: Joi.object({
    days: Joi.number().integer().min(1).max(MAX_FUEL_FORECAST_DAYS),
  }),
};

const theftRiskFleet = {
  query: Joi.object({
    company: objectId(),
  }),
};

module.exports = { vehicleIdParam, fuelForecast, theftRiskFleet };
