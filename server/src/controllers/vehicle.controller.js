const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');
const vehicleService = require('../services/vehicle.service');

const create = catchAsync(async (req, res) => {
  const vehicle = await vehicleService.create(req.body, req.user);
  return ApiResponse.created(res, { message: 'Vehicle created successfully', data: { vehicle } });
});

const list = catchAsync(async (req, res) => {
  const { data, meta } = await vehicleService.list(req.query, req.user);
  return ApiResponse.success(res, { message: 'Vehicles fetched successfully', data, meta });
});

const getById = catchAsync(async (req, res) => {
  const vehicle = await vehicleService.getById(req.params.id, req.user);
  return ApiResponse.success(res, { message: 'Vehicle fetched successfully', data: { vehicle } });
});

const update = catchAsync(async (req, res) => {
  const vehicle = await vehicleService.update(req.params.id, req.body, req.user);
  return ApiResponse.success(res, { message: 'Vehicle updated successfully', data: { vehicle } });
});

const retire = catchAsync(async (req, res) => {
  const vehicle = await vehicleService.retire(req.params.id, req.user);
  return ApiResponse.success(res, { message: 'Vehicle retired successfully', data: { vehicle } });
});

const reactivate = catchAsync(async (req, res) => {
  const vehicle = await vehicleService.reactivate(req.params.id, req.user);
  return ApiResponse.success(res, { message: 'Vehicle reactivated successfully', data: { vehicle } });
});

const assignDriver = catchAsync(async (req, res) => {
  const vehicle = await vehicleService.assignDriver(req.params.id, req.body.driverId, req.user);
  return ApiResponse.success(res, { message: 'Driver assigned successfully', data: { vehicle } });
});

const unassignDriver = catchAsync(async (req, res) => {
  const vehicle = await vehicleService.unassignDriver(req.params.id, req.user);
  return ApiResponse.success(res, { message: 'Driver unassigned successfully', data: { vehicle } });
});

const uploadPhoto = catchAsync(async (req, res) => {
  const vehicle = await vehicleService.uploadPhoto(req.params.id, req.file, req.user);
  return ApiResponse.success(res, { message: 'Vehicle photo uploaded successfully', data: { vehicle } });
});

module.exports = {
  create,
  list,
  getById,
  update,
  retire,
  reactivate,
  assignDriver,
  unassignDriver,
  uploadPhoto,
};
