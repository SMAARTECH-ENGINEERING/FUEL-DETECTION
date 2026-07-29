const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');
const companyService = require('../services/company.service');

const create = catchAsync(async (req, res) => {
  const { company, user } = await companyService.create(req.body, req.user);
  return ApiResponse.created(res, {
    message: 'Company created successfully',
    data: { company, user },
  });
});

const list = catchAsync(async (req, res) => {
  const { data, meta } = await companyService.list(req.query);
  return ApiResponse.success(res, { message: 'Companies fetched successfully', data, meta });
});

const getById = catchAsync(async (req, res) => {
  const company = await companyService.getById(req.params.id, req.user);
  return ApiResponse.success(res, { message: 'Company fetched successfully', data: { company } });
});

const update = catchAsync(async (req, res) => {
  const company = await companyService.update(req.params.id, req.body, req.user);
  return ApiResponse.success(res, { message: 'Company updated successfully', data: { company } });
});

const deactivate = catchAsync(async (req, res) => {
  const company = await companyService.deactivate(req.params.id);
  return ApiResponse.success(res, { message: 'Company deactivated successfully', data: { company } });
});

const reactivate = catchAsync(async (req, res) => {
  const company = await companyService.reactivate(req.params.id);
  return ApiResponse.success(res, { message: 'Company reactivated successfully', data: { company } });
});

module.exports = { create, list, getById, update, deactivate, reactivate };
