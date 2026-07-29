const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');
const geofenceService = require('../services/geofence.service');

const create = catchAsync(async (req, res) => {
  const geofence = await geofenceService.create(req.body, req.user);
  return ApiResponse.created(res, { message: 'Geofence created successfully', data: { geofence } });
});

const list = catchAsync(async (req, res) => {
  const { data, meta } = await geofenceService.list(req.query, req.user);
  return ApiResponse.success(res, { message: 'Geofences fetched successfully', data, meta });
});

const getById = catchAsync(async (req, res) => {
  const geofence = await geofenceService.getById(req.params.id, req.user);
  return ApiResponse.success(res, { message: 'Geofence fetched successfully', data: { geofence } });
});

const update = catchAsync(async (req, res) => {
  const geofence = await geofenceService.update(req.params.id, req.body, req.user);
  return ApiResponse.success(res, { message: 'Geofence updated successfully', data: { geofence } });
});

const deactivate = catchAsync(async (req, res) => {
  const geofence = await geofenceService.deactivate(req.params.id, req.user);
  return ApiResponse.success(res, { message: 'Geofence deactivated successfully', data: { geofence } });
});

const reactivate = catchAsync(async (req, res) => {
  const geofence = await geofenceService.reactivate(req.params.id, req.user);
  return ApiResponse.success(res, { message: 'Geofence reactivated successfully', data: { geofence } });
});

const listEvents = catchAsync(async (req, res) => {
  const { data, meta } = await geofenceService.listEvents(req.params.id, req.query, req.user);
  return ApiResponse.success(res, { message: 'Geofence events fetched successfully', data, meta });
});

module.exports = { create, list, getById, update, deactivate, reactivate, listEvents };
