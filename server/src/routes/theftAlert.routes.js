const express = require('express');
const theftAlertController = require('../controllers/theftAlert.controller');
const validate = require('../validators/validate');
const theftAlertValidator = require('../validators/theftAlert.validator');
const { protect } = require('../middleware/authenticate');
const { requirePermission } = require('../middleware/rbac');

const router = express.Router();

/**
 * @swagger
 * /theft-alerts:
 *   get:
 *     summary: List theft alerts (fleet-wide inbox, company-scoped unless super_admin)
 *     tags: [Fuel Theft Detection]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: vehicle
 *         schema: { type: string }
 *       - in: query
 *         name: severity
 *         schema: { type: string, enum: [low, medium, high] }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [open, acknowledged, resolved, false_positive] }
 *     responses:
 *       200: { description: Theft alerts fetched successfully }
 */
router.get('/', protect, requirePermission('theftAlert:read'), validate(theftAlertValidator.list), theftAlertController.list);

/**
 * @swagger
 * /theft-alerts/{id}:
 *   get:
 *     summary: Get a theft alert by ID
 *     tags: [Fuel Theft Detection]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Theft alert fetched successfully }
 */
router.get(
  '/:id',
  protect,
  requirePermission('theftAlert:read'),
  validate(theftAlertValidator.idParam),
  theftAlertController.getById
);

/**
 * @swagger
 * /theft-alerts/{id}/status:
 *   patch:
 *     summary: Acknowledge, resolve, or dismiss (false_positive) a theft alert
 *     tags: [Fuel Theft Detection]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status: { type: string, enum: [acknowledged, resolved, false_positive] }
 *               resolutionNotes: { type: string }
 *     responses:
 *       200: { description: Theft alert status updated successfully }
 *       400: { description: Invalid status transition }
 */
router.patch(
  '/:id/status',
  protect,
  requirePermission('theftAlert:manage'),
  validate(theftAlertValidator.updateStatus),
  theftAlertController.updateStatus
);

module.exports = router;
