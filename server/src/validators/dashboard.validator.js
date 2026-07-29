const Joi = require('joi');
const { objectId } = require('./common.validator');
const { MAX_TRENDS_DAYS } = require('../constants/dashboard');

const overview = {
  query: Joi.object({
    company: objectId(),
  }),
};

const trends = {
  query: Joi.object({
    company: objectId(),
    days: Joi.number().integer().min(1).max(MAX_TRENDS_DAYS),
  }),
};

module.exports = { overview, trends };
