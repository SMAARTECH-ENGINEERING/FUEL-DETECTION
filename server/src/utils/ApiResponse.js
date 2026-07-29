const httpStatusCodes = require('../constants/httpStatusCodes');

class ApiResponse {
  constructor(statusCode, message, data = null, meta = null) {
    this.success = statusCode < 400;
    this.statusCode = statusCode;
    this.message = message;
    if (data !== null) this.data = data;
    if (meta !== null) this.meta = meta;
  }

  send(res) {
    return res.status(this.statusCode).json(this);
  }

  static success(res, { message = 'Success', data = null, meta = null, statusCode = httpStatusCodes.OK } = {}) {
    return new ApiResponse(statusCode, message, data, meta).send(res);
  }

  static created(res, { message = 'Created successfully', data = null, meta = null } = {}) {
    return new ApiResponse(httpStatusCodes.CREATED, message, data, meta).send(res);
  }

  static noContent(res, { message = 'No content' } = {}) {
    return new ApiResponse(httpStatusCodes.NO_CONTENT, message).send(res);
  }
}

module.exports = ApiResponse;
