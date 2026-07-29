const rateLimit = require('express-rate-limit');
const env = require('../config/env');
const httpStatusCodes = require('../constants/httpStatusCodes');

// Rate limiting is a production/abuse-prevention concern, not something an
// automated test run should have to satisfy. The full test suite (all files
// share one process under --runInBand, and therefore one limiter store) now
// makes well over 1000 cumulative requests per run — comfortably enough to
// occasionally trip a 300/15min ceiling meant for real traffic, causing
// sporadic, hard-to-reproduce 429s unrelated to whatever a given test is
// actually checking. Skipping all three limiters in the test environment
// only (never dev/prod) removes that noise without weakening real throttling.
const skipInTest = () => env.isTest;

const apiLimiter = rateLimit({
  windowMs: env.rateLimit.windowMs,
  max: env.rateLimit.max,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTest,
  handler: (req, res) => {
    res.status(httpStatusCodes.TOO_MANY_REQUESTS).json({
      success: false,
      statusCode: httpStatusCodes.TOO_MANY_REQUESTS,
      message: 'Too many requests. Please try again later.',
    });
  },
});

// Tighter limit for brute-force-sensitive auth endpoints (login/register/forgot-password).
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  skip: skipInTest,
  handler: (req, res) => {
    res.status(httpStatusCodes.TOO_MANY_REQUESTS).json({
      success: false,
      statusCode: httpStatusCodes.TOO_MANY_REQUESTS,
      message: 'Too many attempts. Please try again later.',
    });
  },
});

// Devices ping far more frequently than a human drives admin actions —
// a separate, more generous limiter for the telemetry ingest route.
const telemetryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 2000,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTest,
  handler: (req, res) => {
    res.status(httpStatusCodes.TOO_MANY_REQUESTS).json({
      success: false,
      statusCode: httpStatusCodes.TOO_MANY_REQUESTS,
      message: 'Too many requests. Please try again later.',
    });
  },
});

module.exports = { apiLimiter, authLimiter, telemetryLimiter };
