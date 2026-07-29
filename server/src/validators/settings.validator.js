const Joi = require('joi');
const { objectId } = require('./common.validator');
const { isValidTimezone } = require('../utils/timezone');

const timezoneValidator = (value, helpers) => {
  if (!isValidTimezone(value)) return helpers.error('any.invalid');
  return value;
};

const get = {
  query: Joi.object({ company: objectId() }),
};

const update = {
  body: Joi.object({
    company: objectId(),
    fuelEventThresholdPercent: Joi.number().min(1).max(50),
    theftHighSeverityDropPercent: Joi.number().min(1).max(100),
    theftStationaryDistanceKm: Joi.number().min(0).max(10),
    theftStationarySpeedKmh: Joi.number().min(0).max(50),
    timezone: Joi.string().custom(timezoneValidator).messages({ 'any.invalid': 'timezone must be a valid IANA timezone name' }),
  }).min(1),
};

module.exports = { get, update };
