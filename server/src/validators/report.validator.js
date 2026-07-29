const Joi = require('joi');
const { objectId } = require('./common.validator');
const { REPORT_FORMAT_VALUES } = require('../constants/report');

const reportQuery = {
  query: Joi.object({
    company: objectId(),
    vehicle: objectId(),
    from: Joi.date(),
    to: Joi.date().when('from', { is: Joi.exist(), then: Joi.date().min(Joi.ref('from')) }),
    format: Joi.string().valid(...REPORT_FORMAT_VALUES),
  }),
};

module.exports = { reportQuery };
