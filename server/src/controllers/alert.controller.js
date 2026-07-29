const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');
const alertService = require('../services/alert.service');

const list = catchAsync(async (req, res) => {
  const { data, meta } = await alertService.list(req.query, req.user);
  return ApiResponse.success(res, { message: 'Alerts fetched successfully', data, meta });
});

const getById = catchAsync(async (req, res) => {
  const alert = await alertService.getById(req.params.id, req.user);
  return ApiResponse.success(res, { message: 'Alert fetched successfully', data: { alert } });
});

const markAsRead = catchAsync(async (req, res) => {
  const alert = await alertService.markAsRead(req.params.id, req.user);
  return ApiResponse.success(res, { message: 'Alert marked as read', data: { alert } });
});

const markAsUnread = catchAsync(async (req, res) => {
  const alert = await alertService.markAsUnread(req.params.id, req.user);
  return ApiResponse.success(res, { message: 'Alert marked as unread', data: { alert } });
});

const dismiss = catchAsync(async (req, res) => {
  const alert = await alertService.dismiss(req.params.id, req.user);
  return ApiResponse.success(res, { message: 'Alert dismissed', data: { alert } });
});

const markAllAsRead = catchAsync(async (req, res) => {
  const result = await alertService.markAllAsRead(req.user);
  return ApiResponse.success(res, { message: 'All alerts marked as read', data: result });
});

module.exports = { list, getById, markAsRead, markAsUnread, dismiss, markAllAsRead };
