const ApiError = require('../utils/ApiError');
const messages = require('../constants/messages');

/**
 * Generic Joi validation middleware factory.
 * @param {object} schema - { body?: Joi.Schema, params?: Joi.Schema, query?: Joi.Schema }
 */
const validate = (schema) => (req, res, next) => {
  const errors = [];

  ['params', 'query', 'body'].forEach((key) => {
    if (!schema[key]) return;

    const { value, error } = schema[key].validate(req[key], {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      error.details.forEach((detail) => {
        errors.push({ field: detail.path.join('.'), message: detail.message });
      });
    } else {
      req[key] = value;
    }
  });

  if (errors.length > 0) {
    return next(ApiError.badRequest(messages.GENERIC.VALIDATION_FAILED, errors));
  }

  return next();
};

module.exports = validate;
