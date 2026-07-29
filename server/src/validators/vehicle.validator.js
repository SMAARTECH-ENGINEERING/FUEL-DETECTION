const Joi = require('joi');
const { objectId } = require('./common.validator');
const { FUEL_TYPE_VALUES } = require('../constants/fuelType');
const { VEHICLE_STATUS_VALUES, OPERATIONAL_STATUS_VALUES } = require('../constants/vehicleStatus');

const currentYear = new Date().getFullYear();
const vinPattern = /^[A-HJ-NPR-Z0-9]{17}$/;

const create = {
  body: Joi.object({
    company: objectId(),
    registrationNumber: Joi.string().trim().uppercase().min(2).max(20).required(),
    vin: Joi.string().trim().uppercase().pattern(vinPattern).allow('', null),
    make: Joi.string().trim().min(1).max(50).required(),
    model: Joi.string().trim().min(1).max(50).required(),
    year: Joi.number().integer().min(1980).max(currentYear + 1).required(),
    color: Joi.string().trim().max(30).allow('', null),
    fuelType: Joi.string()
      .valid(...FUEL_TYPE_VALUES)
      .required(),
    fuelTankCapacity: Joi.number().positive().required(),
    odometerReading: Joi.number().min(0),
    purchaseDate: Joi.date().allow(null),
    insuranceExpiry: Joi.date().allow(null),
    registrationExpiry: Joi.date().allow(null),
  }),
};

const idParam = {
  params: Joi.object({ id: objectId().required() }),
};

const update = {
  params: Joi.object({ id: objectId().required() }),
  body: Joi.object({
    registrationNumber: Joi.string().trim().uppercase().min(2).max(20),
    vin: Joi.string().trim().uppercase().pattern(vinPattern).allow('', null),
    make: Joi.string().trim().min(1).max(50),
    model: Joi.string().trim().min(1).max(50),
    year: Joi.number().integer().min(1980).max(currentYear + 1),
    color: Joi.string().trim().max(30).allow('', null),
    fuelType: Joi.string().valid(...FUEL_TYPE_VALUES),
    fuelTankCapacity: Joi.number().positive(),
    odometerReading: Joi.number().min(0),
    status: Joi.string().valid(...OPERATIONAL_STATUS_VALUES),
    purchaseDate: Joi.date().allow(null),
    insuranceExpiry: Joi.date().allow(null),
    registrationExpiry: Joi.date().allow(null),
  }).min(1),
};

const list = {
  query: Joi.object({
    page: Joi.number().integer().min(1),
    limit: Joi.number().integer().min(1).max(100),
    sort: Joi.string().max(200),
    fields: Joi.string().max(200),
    search: Joi.string().trim().max(100),
    status: Joi.string().valid(...VEHICLE_STATUS_VALUES),
    fuelType: Joi.string().valid(...FUEL_TYPE_VALUES),
    company: objectId(),
    assignedDriver: objectId(),
  }),
};

const assignDriver = {
  params: Joi.object({ id: objectId().required() }),
  body: Joi.object({
    driverId: objectId().required(),
  }),
};

module.exports = { create, idParam, update, list, assignDriver };
