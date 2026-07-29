const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');
const roleService = require('../services/role.service');

const getAllRoles = catchAsync(async (req, res) => {
  const data = roleService.getAllRoles();
  return ApiResponse.success(res, { message: 'Roles fetched successfully', data });
});

const getMyPermissions = catchAsync(async (req, res) => {
  const data = roleService.getPermissionsForRole(req.user.role);
  return ApiResponse.success(res, { message: 'Permissions fetched successfully', data });
});

module.exports = { getAllRoles, getMyPermissions };
