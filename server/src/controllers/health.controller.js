const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');
const healthService = require('../services/health.service');

const getHealth = catchAsync(async (req, res) => {
  const data = healthService.getHealthStatus();
  return ApiResponse.success(res, { message: 'Service is healthy', data });
});

module.exports = { getHealth };
