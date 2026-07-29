const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');
const dashboardService = require('../services/dashboard.service');

const overview = catchAsync(async (req, res) => {
  const data = await dashboardService.getOverview(req.query, req.user);
  return ApiResponse.success(res, { message: 'Dashboard overview fetched successfully', data });
});

const trends = catchAsync(async (req, res) => {
  const data = await dashboardService.getTrends(req.query, req.user);
  return ApiResponse.success(res, { message: 'Dashboard trends fetched successfully', data });
});

const vehicles = catchAsync(async (req, res) => {
  const data = await dashboardService.getVehiclesOverview(req.query, req.user);
  return ApiResponse.success(res, { message: 'Dashboard vehicle overview fetched successfully', data });
});

module.exports = { overview, trends, vehicles };
