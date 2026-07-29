const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');
const httpStatusCodes = require('../constants/httpStatusCodes');
const messages = require('../constants/messages');
const logger = require('../config/logger');
const env = require('../config/env');

// eslint-disable-next-line no-unused-vars
const notFoundHandler = (req, res, next) => {
  next(ApiError.notFound(`${messages.GENERIC.ROUTE_NOT_FOUND}: ${req.originalUrl}`));
};

const normalizeError = (err) => {
  if (err instanceof ApiError) return err;

  if (err instanceof mongoose.Error.ValidationError) {
    const errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    return new ApiError(httpStatusCodes.BAD_REQUEST, messages.GENERIC.VALIDATION_FAILED, errors);
  }

  if (err instanceof mongoose.Error.CastError) {
    return new ApiError(httpStatusCodes.BAD_REQUEST, `Invalid value for field: ${err.path}`);
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0];
    return new ApiError(httpStatusCodes.CONFLICT, `Duplicate value for field: ${field}`);
  }

  if (err.name === 'JsonWebTokenError') {
    return new ApiError(httpStatusCodes.UNAUTHORIZED, 'Invalid authentication token');
  }

  if (err.name === 'TokenExpiredError') {
    return new ApiError(httpStatusCodes.UNAUTHORIZED, 'Authentication token has expired');
  }

  if (err.name === 'MulterError') {
    return new ApiError(httpStatusCodes.BAD_REQUEST, err.message);
  }

  // Well-behaved libraries (e.g. body-parser's "entity too large") set a real
  // 4xx status on the error — surface that instead of masking it as a 500.
  const libraryStatus = err.status || err.statusCode;
  if (typeof libraryStatus === 'number' && libraryStatus >= 400 && libraryStatus < 500) {
    return new ApiError(libraryStatus, err.message || messages.GENERIC.VALIDATION_FAILED);
  }

  return new ApiError(httpStatusCodes.INTERNAL_SERVER_ERROR, err.message || messages.GENERIC.INTERNAL_ERROR, [], false);
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  const apiError = normalizeError(err);

  const logPayload = {
    method: req.method,
    url: req.originalUrl,
    statusCode: apiError.statusCode,
    message: apiError.message,
    stack: err.stack,
  };

  if (apiError.statusCode >= 500) {
    logger.error(JSON.stringify(logPayload));
  } else {
    logger.warn(JSON.stringify(logPayload));
  }

  res.status(apiError.statusCode).json({
    success: false,
    statusCode: apiError.statusCode,
    message: apiError.isOperational ? apiError.message : messages.GENERIC.INTERNAL_ERROR,
    errors: apiError.errors || [],
    ...(env.isProd ? {} : { stack: err.stack }),
  });
};

module.exports = { errorHandler, notFoundHandler };
