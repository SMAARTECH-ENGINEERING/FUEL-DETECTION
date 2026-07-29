const express = require('express');
const telemetryController = require('../controllers/telemetry.controller');
const validate = require('../validators/validate');
const telemetryValidator = require('../validators/telemetry.validator');
const { protect } = require('../middleware/authenticate');
const { requirePermission } = require('../middleware/rbac');
const { authenticateDevice } = require('../middleware/authenticateDevice');
const { telemetryLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

/**
 * @swagger
 * /telemetry:
 *   post:
 *     summary: Ingest one telemetry reading or a batch (device-authenticated)
 *     tags: [Telemetry API]
 *     parameters:
 *       - in: header
 *         name: X-Device-Api-Key
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             oneOf:
 *               - type: object
 *               - type: array
 *                 items: { type: object }
 *     responses:
 *       201: { description: Ingested reading(s) }
 *       401: { description: Invalid or missing device API key }
 *   get:
 *     summary: List historical telemetry (company-scoped unless super_admin)
 *     tags: [Telemetry API]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: vehicle
 *         schema: { type: string }
 *       - in: query
 *         name: device
 *         schema: { type: string }
 *       - in: query
 *         name: timestamp[gte]
 *         schema: { type: string, format: date-time }
 *       - in: query
 *         name: timestamp[lte]
 *         schema: { type: string, format: date-time }
 *     responses:
 *       200: { description: Telemetry fetched successfully }
 */
router
  .route('/')
  .post(telemetryLimiter, authenticateDevice, validate(telemetryValidator.ingest), telemetryController.ingest)
  .get(protect, requirePermission('telemetry:read'), validate(telemetryValidator.list), telemetryController.list);

/**
 * @swagger
 * /telemetry/latest:
 *   get:
 *     summary: Latest reading for one vehicle, or one-per-vehicle fleet-wide
 *     tags: [Telemetry API]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: vehicle
 *         schema: { type: string }
 *     responses:
 *       200: { description: Latest telemetry fetched successfully }
 */
router.get(
  '/latest',
  protect,
  requirePermission('telemetry:read'),
  validate(telemetryValidator.latest),
  telemetryController.latest
);

module.exports = router;
