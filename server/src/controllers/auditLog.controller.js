const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');
const auditLogService = require('../services/auditLog.service');

const list = catchAsync(async (req, res) => {
  const { data, meta } = await auditLogService.list(req.query, req.user);
  return ApiResponse.success(res, { message: 'Audit logs fetched successfully', data, meta });
});

const getById = catchAsync(async (req, res) => {
  const entry = await auditLogService.getById(req.params.id, req.user);
  return ApiResponse.success(res, { message: 'Audit log entry fetched successfully', data: { entry } });
});

module.exports = { list, getById };
