const Joi = require('joi');
const { objectId } = require('./common.validator');
const {
  GEOFENCE_TYPE_VALUES,
  GEOFENCE_APPLIES_TO_VALUES,
  GEOFENCE_APPLIES_TO,
  GEOFENCE_ALERT_ON_VALUES,
  GEOFENCE_EVENT_TYPE_VALUES,
} = require('../constants/geofence');

const pointSchema = Joi.object({
  lat: Joi.number().min(-90).max(90).required(),
  lng: Joi.number().min(-180).max(180).required(),
});

const dateRange = Joi.object({
  gte: Joi.date(),
  gt: Joi.date(),
  lte: Joi.date(),
  lt: Joi.date(),
});

const create = {
  body: Joi.object({
    company: objectId(),
    name: Joi.string().trim().min(2).max(100).required(),
    type: Joi.string()
      .valid(...GEOFENCE_TYPE_VALUES)
      .required(),
    center: pointSchema.when('type', { is: 'circle', then: Joi.required(), otherwise: Joi.forbidden() }),
    radiusKm: Joi.number()
      .positive()
      .when('type', { is: 'circle', then: Joi.required(), otherwise: Joi.forbidden() }),
    polygon: Joi.array()
      .items(pointSchema)
      .min(3)
      .when('type', { is: 'polygon', then: Joi.required(), otherwise: Joi.forbidden() }),
    appliesTo: Joi.string()
      .valid(...GEOFENCE_APPLIES_TO_VALUES)
      .default(GEOFENCE_APPLIES_TO.ALL_VEHICLES),
    vehicles: Joi.array()
      .items(objectId())
      .when('appliesTo', {
        is: GEOFENCE_APPLIES_TO.SPECIFIC_VEHICLES,
        then: Joi.array().items(objectId()).min(1).required(),
        otherwise: Joi.forbidden(),
      }),
    alertOn: Joi.string().valid(...GEOFENCE_ALERT_ON_VALUES),
  }),
};

const idParam = {
  params: Joi.object({ id: objectId().required() }),
};

const update = {
  params: Joi.object({ id: objectId().required() }),
  body: Joi.object({
    name: Joi.string().trim().min(2).max(100),
    type: Joi.string().valid(...GEOFENCE_TYPE_VALUES),
    center: pointSchema.when('type', { is: 'circle', then: Joi.required(), otherwise: Joi.optional() }),
    radiusKm: Joi.number()
      .positive()
      .when('type', { is: 'circle', then: Joi.required(), otherwise: Joi.optional() }),
    polygon: Joi.array()
      .items(pointSchema)
      .min(3)
      .when('type', { is: 'polygon', then: Joi.required(), otherwise: Joi.optional() }),
    appliesTo: Joi.string().valid(...GEOFENCE_APPLIES_TO_VALUES),
    vehicles: Joi.array()
      .items(objectId())
      .when('appliesTo', {
        is: GEOFENCE_APPLIES_TO.SPECIFIC_VEHICLES,
        then: Joi.array().items(objectId()).min(1).required(),
        otherwise: Joi.optional(),
      }),
    alertOn: Joi.string().valid(...GEOFENCE_ALERT_ON_VALUES),
  }).min(1),
};

const list = {
  query: Joi.object({
    page: Joi.number().integer().min(1),
    limit: Joi.number().integer().min(1).max(100),
    sort: Joi.string().max(200),
    search: Joi.string().trim().max(100),
    type: Joi.string().valid(...GEOFENCE_TYPE_VALUES),
    status: Joi.string().valid('active', 'inactive'),
  }),
};

const listEvents = {
  params: Joi.object({ id: objectId().required() }),
  query: Joi.object({
    page: Joi.number().integer().min(1),
    limit: Joi.number().integer().min(1).max(100),
    sort: Joi.string().max(200),
    vehicle: objectId(),
    eventType: Joi.string().valid(...GEOFENCE_EVENT_TYPE_VALUES),
    timestamp: dateRange,
  }),
};

module.exports = { create, idParam, update, list, listEvents };
