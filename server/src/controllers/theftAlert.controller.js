const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');
const theftAlertService = require('../services/theftAlert.service');

const list = catchAsync(async (req, res) => {
  const { data, meta } = await theftAlertService.list(req.query, req.user);
  return ApiResponse.success(res, { message: 'Theft alerts fetched successfully', data, meta });
});

const getById = catchAsync(async (req, res) => {
  const alert = await theftAlertService.getById(req.params.id, req.user);
  return ApiResponse.success(res, { message: 'Theft alert fetched successfully', data: { alert } });
});

const updateStatus = catchAsync(async (req, res) => {
  const alert = await theftAlertService.updateStatus(req.params.id, req.body, req.user);
  return ApiResponse.success(res, { message: 'Theft alert status updated successfully', data: { alert } });
});

module.exports = { list, getById, updateStatus };
