const catchAsync = require("../utils/catchAsync");
const ApiResponse = require("../utils/ApiResponse");
const gpsService = require("../services/gps.service");

const getCurrentLocation = catchAsync(async (req, res) => {
  const location = await gpsService.getCurrentLocation(
    req.params.vehicleId,
    req.user,
  );
  return ApiResponse.success(res, {
    message: "Current location fetched successfully",
    data: location,
  });
});

const getHistory = catchAsync(async (req, res) => {
  const { data, meta } = await gpsService.getHistory(
    req.params.vehicleId,
    req.query,
    req.user,
  );
  return ApiResponse.success(res, {
    message: "Location history fetched successfully",
    data,
    meta,
  });
});

const getFleetLocations = catchAsync(async (req, res) => {
  const data = await gpsService.getFleetLocations(req.user);
  return ApiResponse.success(res, {
    message: "Fleet locations fetched successfully",
    data,
  });
});

module.exports = { getCurrentLocation, getHistory, getFleetLocations };
