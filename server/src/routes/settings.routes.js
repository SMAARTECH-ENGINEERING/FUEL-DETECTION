const express = require('express');
const settingsController = require('../controllers/settings.controller');
const validate = require('../validators/validate');
const settingsValidator = require('../validators/settings.validator');
const { protect } = require('../middleware/authenticate');
const { requirePermission } = require('../middleware/rbac');

const router = express.Router();

/**
 * @swagger
 * /settings:
 *   get:
 *     summary: Get the company's current settings (or defaults if never customized)
 *     tags: [Settings]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: company
 *         schema: { type: string }
 *         description: super_admin only
 *     responses:
 *       200: { description: Settings fetched successfully }
 *   patch:
 *     summary: Update (upsert) the company's settings
 *     tags: [Settings]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               fuelEventThresholdPercent: { type: number }
 *               theftHighSeverityDropPercent: { type: number }
 *               theftStationaryDistanceKm: { type: number }
 *               theftStationarySpeedKmh: { type: number }
 *               timezone: { type: string, example: Asia/Kolkata }
 *     responses:
 *       200: { description: Settings updated successfully }
 */
router
  .route('/')
  .get(protect, requirePermission('setting:read'), validate(settingsValidator.get), settingsController.get)
  .patch(protect, requirePermission('setting:manage'), validate(settingsValidator.update), settingsController.update);

module.exports = router;
