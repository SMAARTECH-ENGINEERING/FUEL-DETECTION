const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');
const tripService = require('../services/trip.service');

const list = catchAsync(async (req, res) => {
  const { data, meta } = await tripService.list(req.query, req.user);
  return ApiResponse.success(res, { message: 'Trips fetched successfully', data, meta });
});

const getById = catchAsync(async (req, res) => {
  const trip = await tripService.getById(req.params.id, req.user);
  return ApiResponse.success(res, { message: 'Trip fetched successfully', data: { trip } });
});

const getCurrentTrip = catchAsync(async (req, res) => {
  const trip = await tripService.getCurrentTrip(req.params.vehicleId, req.user);
  return ApiResponse.success(res, { message: 'Current trip fetched successfully', data: { trip } });
});

module.exports = { list, getById, getCurrentTrip };
