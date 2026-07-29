const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');
const maintenanceScheduleService = require('../services/maintenanceSchedule.service');

const create = catchAsync(async (req, res) => {
  const schedule = await maintenanceScheduleService.create(req.body, req.user);
  return ApiResponse.created(res, { message: 'Maintenance schedule created successfully', data: { schedule } });
});

const list = catchAsync(async (req, res) => {
  const { data, meta } = await maintenanceScheduleService.list(req.query, req.user);
  return ApiResponse.success(res, { message: 'Maintenance schedules fetched successfully', data, meta });
});

const listDue = catchAsync(async (req, res) => {
  const schedules = await maintenanceScheduleService.listDue(req.user);
  return ApiResponse.success(res, { message: 'Due maintenance schedules fetched successfully', data: { schedules } });
});

const getById = catchAsync(async (req, res) => {
  const schedule = await maintenanceScheduleService.getById(req.params.id, req.user);
  return ApiResponse.success(res, { message: 'Maintenance schedule fetched successfully', data: { schedule } });
});

const update = catchAsync(async (req, res) => {
  const schedule = await maintenanceScheduleService.update(req.params.id, req.body, req.user);
  return ApiResponse.success(res, { message: 'Maintenance schedule updated successfully', data: { schedule } });
});

const deactivate = catchAsync(async (req, res) => {
  const schedule = await maintenanceScheduleService.deactivate(req.params.id, req.user);
  return ApiResponse.success(res, { message: 'Maintenance schedule deactivated successfully', data: { schedule } });
});

const reactivate = catchAsync(async (req, res) => {
  const schedule = await maintenanceScheduleService.reactivate(req.params.id, req.user);
  return ApiResponse.success(res, { message: 'Maintenance schedule reactivated successfully', data: { schedule } });
});

module.exports = { create, list, listDue, getById, update, deactivate, reactivate };
