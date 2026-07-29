const Joi = require('joi');
const { objectId } = require('./common.validator');
const { MAINTENANCE_TYPE_VALUES, MAINTENANCE_SCHEDULE_STATUS_VALUES } = require('../constants/maintenance');

const dateRange = Joi.object({
  gte: Joi.date(),
  gt: Joi.date(),
  lte: Joi.date(),
  lt: Joi.date(),
});

const createSchedule = {
  body: Joi.object({
    company: objectId(),
    vehicle: objectId().required(),
    type: Joi.string()
      .valid(...MAINTENANCE_TYPE_VALUES)
      .required(),
    intervalKm: Joi.number().positive(),
    intervalDays: Joi.number().positive(),
    // Optional prior-service baseline — a vehicle that already had
    // maintenance done before this system existed. Both required together:
    // a date with no odometer reading (or vice versa) can't seed a baseline
    // for whichever interval type was actually configured.
    lastServiceOdometer: Joi.number().min(0),
    lastServiceDate: Joi.date(),
    notes: Joi.string().trim().max(500),
  })
    .or('intervalKm', 'intervalDays')
    .and('lastServiceOdometer', 'lastServiceDate'),
};

const idParam = {
  params: Joi.object({ id: objectId().required() }),
};

const updateSchedule = {
  params: Joi.object({ id: objectId().required() }),
  body: Joi.object({
    type: Joi.string().valid(...MAINTENANCE_TYPE_VALUES),
    intervalKm: Joi.number().positive().allow(null),
    intervalDays: Joi.number().positive().allow(null),
    notes: Joi.string().trim().max(500).allow(null),
  }).min(1),
};

const listSchedules = {
  query: Joi.object({
    page: Joi.number().integer().min(1),
    limit: Joi.number().integer().min(1).max(100),
    sort: Joi.string().max(200),
    vehicle: objectId(),
    type: Joi.string().valid(...MAINTENANCE_TYPE_VALUES),
    status: Joi.string().valid(...MAINTENANCE_SCHEDULE_STATUS_VALUES),
  }),
};

const createRecord = {
  body: Joi.object({
    company: objectId(),
    vehicle: objectId().required(),
    schedule: objectId(),
    type: Joi.string()
      .valid(...MAINTENANCE_TYPE_VALUES)
      .required(),
    serviceDate: Joi.date().required(),
    odometerAtService: Joi.number().min(0).required(),
    cost: Joi.number().min(0),
    vendor: Joi.string().trim().max(150),
    notes: Joi.string().trim().max(500),
  }),
};

const listRecords = {
  query: Joi.object({
    page: Joi.number().integer().min(1),
    limit: Joi.number().integer().min(1).max(100),
    sort: Joi.string().max(200),
    search: Joi.string().trim().max(100),
    vehicle: objectId(),
    schedule: objectId(),
    type: Joi.string().valid(...MAINTENANCE_TYPE_VALUES),
    serviceDate: dateRange,
  }),
};

module.exports = {
  createSchedule,
  idParam,
  updateSchedule,
  listSchedules,
  createRecord,
  listRecords,
};
