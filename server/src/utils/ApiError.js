const httpStatusCodes = require('../constants/httpStatusCodes');

class ApiError extends Error {
  /**
   * @param {number} statusCode
   * @param {string} message
   * @param {Array<{field: string, message: string}>} errors
   * @param {boolean} isOperational - false for programmer errors that should not leak details
   */
  constructor(statusCode, message, errors = [], isOperational = true) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = isOperational;
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message, errors = []) {
    return new ApiError(httpStatusCodes.BAD_REQUEST, message, errors);
  }

  static unauthorized(message = 'Unauthorized') {
    return new ApiError(httpStatusCodes.UNAUTHORIZED, message);
  }

  static forbidden(message = 'Forbidden') {
    return new ApiError(httpStatusCodes.FORBIDDEN, message);
  }

  static notFound(message = 'Resource not found') {
    return new ApiError(httpStatusCodes.NOT_FOUND, message);
  }

  static conflict(message = 'Resource conflict') {
    return new ApiError(httpStatusCodes.CONFLICT, message);
  }

  static internal(message = 'Internal server error') {
    return new ApiError(httpStatusCodes.INTERNAL_SERVER_ERROR, message, [], false);
  }
}

module.exports = ApiError;
