const Joi = require('joi');
const { objectId } = require('./common.validator');
const { ENGINE_STATUS_VALUES } = require('../constants/engineStatus');

const readingSchema = Joi.object({
  timestamp: Joi.date().required(),
  location: Joi.object({
    lat: Joi.number().min(-90).max(90).required(),
    lng: Joi.number().min(-180).max(180).required(),
  }),
  speed: Joi.number().min(0),
  heading: Joi.number().min(0).max(360),
  altitude: Joi.number(),
  fuelLevel: Joi.number().min(0).max(100),
  odometer: Joi.number().min(0),
  engineStatus: Joi.string().valid(...ENGINE_STATUS_VALUES),
  batteryLevel: Joi.number().min(0).max(100),
  rawPayload: Joi.object().unknown(true),
});

const ingest = {
  body: Joi.alternatives().try(readingSchema, Joi.array().items(readingSchema).min(1).max(500)),
};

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
    fields: Joi.string().max(200),
    vehicle: objectId(),
    device: objectId(),
    timestamp: dateRange,
  }),
};

const latest = {
  query: Joi.object({
    vehicle: objectId(),
  }),
};

module.exports = { ingest, list, latest };
