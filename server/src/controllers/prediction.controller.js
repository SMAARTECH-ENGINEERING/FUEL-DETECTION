const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');
const predictionService = require('../services/prediction.service');

const fuelForecast = catchAsync(async (req, res) => {
  const data = await predictionService.getFuelForecast(req.params.vehicleId, req.query, req.user);
  return ApiResponse.success(res, { message: 'Fuel forecast generated successfully', data });
});

const maintenanceForecast = catchAsync(async (req, res) => {
  const data = await predictionService.getMaintenanceForecast(req.params.vehicleId, req.user);
  return ApiResponse.success(res, { message: 'Maintenance forecast generated successfully', data });
});

const theftRiskForVehicle = catchAsync(async (req, res) => {
  const data = await predictionService.getTheftRiskForVehicle(req.params.vehicleId, req.user);
  return ApiResponse.success(res, { message: 'Theft risk score generated successfully', data });
});

const theftRiskFleet = catchAsync(async (req, res) => {
  const data = await predictionService.getTheftRiskFleet(req.query, req.user);
  return ApiResponse.success(res, { message: 'Fleet theft risk listing generated successfully', data });
});

module.exports = { fuelForecast, maintenanceForecast, theftRiskForVehicle, theftRiskFleet };
