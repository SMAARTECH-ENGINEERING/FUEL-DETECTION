const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');
const maintenanceRecordService = require('../services/maintenanceRecord.service');

const create = catchAsync(async (req, res) => {
  const record = await maintenanceRecordService.create(req.body, req.user);
  return ApiResponse.created(res, { message: 'Maintenance record logged successfully', data: { record } });
});

const list = catchAsync(async (req, res) => {
  const { data, meta } = await maintenanceRecordService.list(req.query, req.user);
  return ApiResponse.success(res, { message: 'Maintenance records fetched successfully', data, meta });
});

const getById = catchAsync(async (req, res) => {
  const record = await maintenanceRecordService.getById(req.params.id, req.user);
  return ApiResponse.success(res, { message: 'Maintenance record fetched successfully', data: { record } });
});

module.exports = { create, list, getById };
