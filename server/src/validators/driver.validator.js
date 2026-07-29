const Joi = require('joi');
const { objectId } = require('./common.validator');
const { DRIVER_STATUS_VALUES } = require('../constants/driverStatus');

const addressSchema = Joi.object({
  street: Joi.string().trim().max(200).allow('', null),
  city: Joi.string().trim().max(100).allow('', null),
  state: Joi.string().trim().max(100).allow('', null),
  country: Joi.string().trim().max(100).allow('', null),
  postalCode: Joi.string().trim().max(20).allow('', null),
});

const emergencyContactSchema = Joi.object({
  name: Joi.string().trim().max(100).allow('', null),
  phone: Joi.string().trim().max(20).allow('', null),
});

const create = {
  body: Joi.object({
    userId: objectId().required(),
    licenseNumber: Joi.string().trim().min(2).max(50).required(),
    licenseClass: Joi.string().trim().max(20).allow('', null),
    licenseExpiry: Joi.date().required(),
    dateOfBirth: Joi.date().less('now').allow(null),
    address: addressSchema,
    emergencyContact: emergencyContactSchema,
  }),
};

const idParam = {
  params: Joi.object({ id: objectId().required() }),
};

const update = {
  params: Joi.object({ id: objectId().required() }),
  body: Joi.object({
    licenseNumber: Joi.string().trim().min(2).max(50),
    licenseClass: Joi.string().trim().max(20).allow('', null),
    licenseExpiry: Joi.date(),
    dateOfBirth: Joi.date().less('now').allow(null),
    address: addressSchema,
    emergencyContact: emergencyContactSchema,
    status: Joi.string().valid(...DRIVER_STATUS_VALUES),
  }).min(1),
};

const list = {
  query: Joi.object({
    page: Joi.number().integer().min(1),
    limit: Joi.number().integer().min(1).max(100),
    sort: Joi.string().max(200),
    fields: Joi.string().max(200),
    search: Joi.string().trim().max(100),
    status: Joi.string().valid(...DRIVER_STATUS_VALUES),
    company: objectId(),
  }),
};

module.exports = { create, idParam, update, list };
