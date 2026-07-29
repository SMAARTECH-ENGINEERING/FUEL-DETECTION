const express = require('express');
const alertController = require('../controllers/alert.controller');
const validate = require('../validators/validate');
const alertValidator = require('../validators/alert.validator');
const { protect } = require('../middleware/authenticate');
const { requirePermission } = require('../middleware/rbac');

const router = express.Router();

/**
 * @swagger
 * /alerts:
 *   get:
 *     summary: List alerts (the unified inbox aggregating every alert-producing module)
 *     tags: [Alerts]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: type
 *         schema: { type: string, enum: [theft] }
 *       - in: query
 *         name: severity
 *         schema: { type: string, enum: [low, medium, high] }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [unread, read, dismissed] }
 *       - in: query
 *         name: vehicle
 *         schema: { type: string }
 *     responses:
 *       200: { description: Alerts fetched successfully }
 */
router.get('/', protect, requirePermission('alert:read'), validate(alertValidator.list), alertController.list);

/**
 * @swagger
 * /alerts/mark-all-read:
 *   patch:
 *     summary: Mark every unread alert (company-scoped) as read
 *     tags: [Alerts]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: All alerts marked as read }
 */
router.patch('/mark-all-read', protect, requirePermission('alert:manage'), alertController.markAllAsRead);

/**
 * @swagger
 * /alerts/{id}:
 *   get:
 *     summary: Get an alert by ID (populates the underlying source record)
 *     tags: [Alerts]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Alert fetched successfully }
 */
router.get('/:id', protect, requirePermission('alert:read'), validate(alertValidator.idParam), alertController.getById);

/**
 * @swagger
 * /alerts/{id}/read:
 *   patch:
 *     summary: Mark an alert as read
 *     tags: [Alerts]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Alert marked as read }
 */
router.patch(
  '/:id/read',
  protect,
  requirePermission('alert:manage'),
  validate(alertValidator.idParam),
  alertController.markAsRead
);

/**
 * @swagger
 * /alerts/{id}/unread:
 *   patch:
 *     summary: Mark an alert as unread
 *     tags: [Alerts]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Alert marked as unread }
 */
router.patch(
  '/:id/unread',
  protect,
  requirePermission('alert:manage'),
  validate(alertValidator.idParam),
  alertController.markAsUnread
);

/**
 * @swagger
 * /alerts/{id}/dismiss:
 *   patch:
 *     summary: Dismiss an alert (terminal — cannot be undone)
 *     tags: [Alerts]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Alert dismissed }
 */
router.patch(
  '/:id/dismiss',
  protect,
  requirePermission('alert:manage'),
  validate(alertValidator.idParam),
  alertController.dismiss
);

module.exports = router;
