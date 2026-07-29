const catchAsync = require('../utils/catchAsync');
const ApiError = require('../utils/ApiError');
const deviceRepository = require('../repositories/device.repository');
const tokenService = require('../services/token.service');
const { DEVICE_STATUSES } = require('../constants/deviceStatus');

/**
 * Authenticates a physical device via its API key (X-Device-Api-Key header),
 * as opposed to `protect` which authenticates a logged-in human user via JWT.
 * Attaches req.device — company/vehicle on it are the only source of truth
 * for who a telemetry reading belongs to; never trust the request body for that.
 */
const authenticateDevice = catchAsync(async (req, res, next) => {
  const rawKey = req.headers['x-device-api-key'];

  if (!rawKey) {
    throw ApiError.unauthorized('Device API key is missing');
  }

  const device = await deviceRepository.findByApiKeyHash(tokenService.hashToken(rawKey));
  if (!device) {
    throw ApiError.unauthorized('Invalid device API key');
  }

  if (device.status === DEVICE_STATUSES.DECOMMISSIONED) {
    throw ApiError.forbidden('This device has been decommissioned');
  }

  if (!device.vehicle) {
    throw ApiError.badRequest('This device is not installed in a vehicle');
  }

  req.device = device;
  next();
});

module.exports = { authenticateDevice };
