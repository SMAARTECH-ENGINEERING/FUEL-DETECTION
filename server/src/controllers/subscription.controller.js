const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');
const subscriptionService = require('../services/subscription.service');
const billingHistoryService = require('../services/billingHistory.service');

const getPlans = catchAsync(async (req, res) => {
  const plans = subscriptionService.getPlans();
  return ApiResponse.success(res, { message: 'Plan catalog fetched successfully', data: { plans } });
});

const getMe = catchAsync(async (req, res) => {
  const data = await subscriptionService.getMe(req.query, req.user);
  return ApiResponse.success(res, { message: 'Subscription fetched successfully', data });
});

const changePlan = catchAsync(async (req, res) => {
  const subscription = await subscriptionService.changePlan(req.body, req.user);
  return ApiResponse.success(res, { message: 'Plan changed successfully', data: { subscription } });
});

const cancel = catchAsync(async (req, res) => {
  const subscription = await subscriptionService.cancel(req.body, req.user);
  return ApiResponse.success(res, { message: 'Subscription canceled successfully', data: { subscription } });
});

const listBillingHistory = catchAsync(async (req, res) => {
  const { data, meta } = await billingHistoryService.list(req.query, req.user);
  return ApiResponse.success(res, { message: 'Billing history fetched successfully', data, meta });
});

const recordBillingHistory = catchAsync(async (req, res) => {
  const entry = await billingHistoryService.record(req.body, req.user);
  return ApiResponse.created(res, { message: 'Billing history entry recorded successfully', data: { entry } });
});

module.exports = { getPlans, getMe, changePlan, cancel, listBillingHistory, recordBillingHistory };
