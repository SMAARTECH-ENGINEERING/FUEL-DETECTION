const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');
const fuelService = require('../services/fuel.service');
const fuelEventService = require('../services/fuelEvent.service');

const getCurrentLevel = catchAsync(async (req, res) => {
  const data = await fuelService.getCurrentLevel(req.params.vehicleId, req.user);
  return ApiResponse.success(res, { message: 'Current fuel level fetched successfully', data });
});

const getHistory = catchAsync(async (req, res) => {
  const { data, meta } = await fuelService.getHistory(req.params.vehicleId, req.query, req.user);
  return ApiResponse.success(res, { message: 'Fuel level history fetched successfully', data, meta });
});

const getEvents = catchAsync(async (req, res) => {
  const { data, meta } = await fuelEventService.listEvents(req.params.vehicleId, req.query, req.user);
  return ApiResponse.success(res, { message: 'Fuel events fetched successfully', data, meta });
});

const getConsumption = catchAsync(async (req, res) => {
  const data = await fuelService.getConsumption(req.params.vehicleId, req.query, req.user);
  return ApiResponse.success(res, { message: 'Fuel consumption fetched successfully', data });
});

module.exports = { getCurrentLevel, getHistory, getEvents, getConsumption };
