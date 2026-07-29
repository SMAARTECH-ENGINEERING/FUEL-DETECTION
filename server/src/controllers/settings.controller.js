const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');
const settingsService = require('../services/settings.service');

const get = catchAsync(async (req, res) => {
  const settings = await settingsService.get(req.query, req.user);
  return ApiResponse.success(res, { message: 'Settings fetched successfully', data: { settings } });
});

const update = catchAsync(async (req, res) => {
  const settings = await settingsService.update(req.body, req.user);
  return ApiResponse.success(res, { message: 'Settings updated successfully', data: { settings } });
});

module.exports = { get, update };
