const asyncHandler = require('express-async-handler');

/**
 * Wraps async controllers/middleware so rejected promises are forwarded to
 * the central error handler instead of crashing the process.
 * Thin wrapper over express-async-handler kept as the single import path
 * used across controllers, so the underlying implementation can change once.
 */
const catchAsync = (fn) => asyncHandler(fn);

module.exports = catchAsync;
