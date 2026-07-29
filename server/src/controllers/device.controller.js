const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');
const deviceService = require('../services/device.service');

const create = catchAsync(async (req, res) => {
  const device = await deviceService.create(req.body, req.user);
  return ApiResponse.created(res, { message: 'Device registered successfully', data: { device } });
});

const list = catchAsync(async (req, res) => {
  const { data, meta } = await deviceService.list(req.query, req.user);
  return ApiResponse.success(res, { message: 'Devices fetched successfully', data, meta });
});

const getById = catchAsync(async (req, res) => {
  const device = await deviceService.getById(req.params.id, req.user);
  return ApiResponse.success(res, { message: 'Device fetched successfully', data: { device } });
});

const update = catchAsync(async (req, res) => {
  const device = await deviceService.update(req.params.id, req.body, req.user);
  return ApiResponse.success(res, { message: 'Device updated successfully', data: { device } });
});

const decommission = catchAsync(async (req, res) => {
  const device = await deviceService.decommission(req.params.id, req.user);
  return ApiResponse.success(res, { message: 'Device decommissioned successfully', data: { device } });
});

const reactivate = catchAsync(async (req, res) => {
  const device = await deviceService.reactivate(req.params.id, req.user);
  return ApiResponse.success(res, { message: 'Device reactivated successfully', data: { device } });
});

const install = catchAsync(async (req, res) => {
  const device = await deviceService.install(req.params.id, req.body.vehicleId, req.user);
  return ApiResponse.success(res, { message: 'Device installed successfully', data: { device } });
});

const uninstall = catchAsync(async (req, res) => {
  const device = await deviceService.uninstall(req.params.id, req.user);
  return ApiResponse.success(res, { message: 'Device uninstalled successfully', data: { device } });
});

const generateApiKey = catchAsync(async (req, res) => {
  const apiKey = await deviceService.generateApiKey(req.params.id, req.user);
  return ApiResponse.success(res, {
    message: 'API key generated. Store it securely — it will not be shown again.',
    data: { apiKey },
  });
});

module.exports = {
  create,
  list,
  getById,
  update,
  decommission,
  reactivate,
  install,
  uninstall,
  generateApiKey,
};
