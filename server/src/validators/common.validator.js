const Joi = require('joi');

const objectId = () =>
  Joi.string()
    .hex()
    .length(24)
    .messages({
      'string.hex': '{{#label}} must be a valid ID',
      'string.length': '{{#label}} must be a valid ID',
    });

module.exports = { objectId };
