const Joi = require('joi');
const { objectId } = require('./common.validator');
const { DEVICE_TYPE_VALUES } = require('../constants/deviceType');
const { DEVICE_STATUS_VALUES, OPERATIONAL_STATUS_VALUES } = require('../constants/deviceStatus');

const imeiPattern = /^\d{15}$/;

const create = {
  body: Joi.object({
    company: objectId(),
    deviceType: Joi.string()
      .valid(...DEVICE_TYPE_VALUES)
      .required(),
    serialNumber: Joi.string().trim().min(2).max(50).required(),
    imei: Joi.string().trim().pattern(imeiPattern).allow('', null),
    simNumber: Joi.string().trim().max(30).allow('', null),
    manufacturer: Joi.string().trim().max(100).allow('', null),
    model: Joi.string().trim().max(100).allow('', null),
    firmwareVersion: Joi.string().trim().max(30).allow('', null),
  }),
};

const idParam = {
  params: Joi.object({ id: objectId().required() }),
};

const update = {
  params: Joi.object({ id: objectId().required() }),
  body: Joi.object({
    serialNumber: Joi.string().trim().min(2).max(50),
    imei: Joi.string().trim().pattern(imeiPattern).allow('', null),
    simNumber: Joi.string().trim().max(30).allow('', null),
    manufacturer: Joi.string().trim().max(100).allow('', null),
    model: Joi.string().trim().max(100).allow('', null),
    firmwareVersion: Joi.string().trim().max(30).allow('', null),
    status: Joi.string().valid(...OPERATIONAL_STATUS_VALUES),
  }).min(1),
};

const list = {
  query: Joi.object({
    page: Joi.number().integer().min(1),
    limit: Joi.number().integer().min(1).max(100),
    sort: Joi.string().max(200),
    fields: Joi.string().max(200),
    search: Joi.string().trim().max(100),
    status: Joi.string().valid(...DEVICE_STATUS_VALUES),
    deviceType: Joi.string().valid(...DEVICE_TYPE_VALUES),
    company: objectId(),
    vehicle: objectId(),
  }),
};

const install = {
  params: Joi.object({ id: objectId().required() }),
  body: Joi.object({
    vehicleId: objectId().required(),
  }),
};

module.exports = { create, idParam, update, list, install };
