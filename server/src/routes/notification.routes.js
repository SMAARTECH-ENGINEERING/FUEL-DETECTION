const express = require('express');
const notificationController = require('../controllers/notification.controller');
const validate = require('../validators/validate');
const notificationValidator = require('../validators/notification.validator');
const { protect } = require('../middleware/authenticate');

const router = express.Router();

/**
 * @swagger
 * /notifications:
 *   get:
 *     summary: List my own notifications (always self-scoped, no permission gate beyond authentication)
 *     tags: [Notifications]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: channel
 *         schema: { type: string, enum: [email, in_app] }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [pending, sent, failed] }
 *       - in: query
 *         name: read
 *         schema: { type: boolean }
 *     responses:
 *       200: { description: Notifications fetched successfully }
 */
router.get('/', protect, validate(notificationValidator.list), notificationController.list);

/**
 * @swagger
 * /notifications/unread-count:
 *   get:
 *     summary: Get my unread notification count
 *     tags: [Notifications]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Unread count fetched successfully }
 */
router.get('/unread-count', protect, notificationController.getUnreadCount);

/**
 * @swagger
 * /notifications/mark-all-read:
 *   patch:
 *     summary: Mark all my notifications as read
 *     tags: [Notifications]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: All notifications marked as read }
 */
router.patch('/mark-all-read', protect, notificationController.markAllAsRead);

/**
 * @swagger
 * /notifications/{id}/read:
 *   patch:
 *     summary: Mark one of my notifications as read
 *     tags: [Notifications]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Notification marked as read }
 */
router.patch(
  '/:id/read',
  protect,
  validate(notificationValidator.idParam),
  notificationController.markAsRead
);

module.exports = router;
