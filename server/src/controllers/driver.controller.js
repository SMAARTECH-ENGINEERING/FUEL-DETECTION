const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');
const driverService = require('../services/driver.service');

const create = catchAsync(async (req, res) => {
  const driver = await driverService.create(req.body, req.user);
  return ApiResponse.created(res, { message: 'Driver profile created successfully', data: { driver } });
});

const list = catchAsync(async (req, res) => {
  const { data, meta } = await driverService.list(req.query, req.user);
  return ApiResponse.success(res, { message: 'Drivers fetched successfully', data, meta });
});

const getById = catchAsync(async (req, res) => {
  const driver = await driverService.getById(req.params.id, req.user);
  return ApiResponse.success(res, { message: 'Driver fetched successfully', data: { driver } });
});

const update = catchAsync(async (req, res) => {
  const driver = await driverService.update(req.params.id, req.body, req.user);
  return ApiResponse.success(res, { message: 'Driver updated successfully', data: { driver } });
});

const terminate = catchAsync(async (req, res) => {
  const driver = await driverService.terminate(req.params.id, req.user);
  return ApiResponse.success(res, { message: 'Driver terminated successfully', data: { driver } });
});

const reactivate = catchAsync(async (req, res) => {
  const driver = await driverService.reactivate(req.params.id, req.user);
  return ApiResponse.success(res, { message: 'Driver reactivated successfully', data: { driver } });
});

const uploadPhoto = catchAsync(async (req, res) => {
  const driver = await driverService.uploadPhoto(req.params.id, req.file, req.user);
  return ApiResponse.success(res, { message: 'Driver photo uploaded successfully', data: { driver } });
});

module.exports = { create, list, getById, update, terminate, reactivate, uploadPhoto };
