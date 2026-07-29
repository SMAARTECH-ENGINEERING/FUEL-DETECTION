const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');
const userService = require('../services/user.service');

const create = catchAsync(async (req, res) => {
  const user = await userService.create(req.body, req.user);
  return ApiResponse.created(res, { message: 'User invited successfully', data: { user } });
});

const list = catchAsync(async (req, res) => {
  const { data, meta } = await userService.list(req.query, req.user);
  return ApiResponse.success(res, { message: 'Users fetched successfully', data, meta });
});

const getById = catchAsync(async (req, res) => {
  const user = await userService.getById(req.params.id, req.user);
  return ApiResponse.success(res, { message: 'User fetched successfully', data: { user } });
});

const update = catchAsync(async (req, res) => {
  const user = await userService.update(req.params.id, req.body, req.user);
  return ApiResponse.success(res, { message: 'User updated successfully', data: { user } });
});

const deactivate = catchAsync(async (req, res) => {
  const user = await userService.deactivate(req.params.id, req.user);
  return ApiResponse.success(res, { message: 'User deactivated successfully', data: { user } });
});

const reactivate = catchAsync(async (req, res) => {
  const user = await userService.reactivate(req.params.id, req.user);
  return ApiResponse.success(res, { message: 'User reactivated successfully', data: { user } });
});

module.exports = { create, list, getById, update, deactivate, reactivate };
