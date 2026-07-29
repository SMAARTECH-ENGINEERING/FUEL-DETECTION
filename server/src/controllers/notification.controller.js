const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');
const notificationService = require('../services/notification.service');

const list = catchAsync(async (req, res) => {
  const { data, meta } = await notificationService.list(req.query, req.user);
  return ApiResponse.success(res, { message: 'Notifications fetched successfully', data, meta });
});

const getUnreadCount = catchAsync(async (req, res) => {
  const data = await notificationService.getUnreadCount(req.user);
  return ApiResponse.success(res, { message: 'Unread count fetched successfully', data });
});

const markAsRead = catchAsync(async (req, res) => {
  const notification = await notificationService.markAsRead(req.params.id, req.user);
  return ApiResponse.success(res, { message: 'Notification marked as read', data: { notification } });
});

const markAllAsRead = catchAsync(async (req, res) => {
  const result = await notificationService.markAllAsRead(req.user);
  return ApiResponse.success(res, { message: 'All notifications marked as read', data: result });
});

module.exports = { list, getUnreadCount, markAsRead, markAllAsRead };
