const express = require('express');
const predictionController = require('../controllers/prediction.controller');
const validate = require('../validators/validate');
const predictionValidator = require('../validators/prediction.validator');
const { protect } = require('../middleware/authenticate');
const { requirePermission } = require('../middleware/rbac');

const router = express.Router();

/**
 * @swagger
 * /predictions/fuel/{vehicleId}:
 *   get:
 *     summary: Fuel consumption forecast (linear-trend projection over recent fuel-drop history)
 *     tags: [AI Prediction]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: vehicleId
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: days
 *         schema: { type: integer, minimum: 1, maximum: 180, default: 30 }
 *     responses:
 *       200: { description: Fuel forecast generated successfully }
 */
router.get(
  '/fuel/:vehicleId',
  protect,
  requirePermission('prediction:read'),
  validate(predictionValidator.fuelForecast),
  predictionController.fuelForecast
);

/**
 * @swagger
 * /predictions/maintenance/{vehicleId}:
 *   get:
 *     summary: Maintenance due-date projection per active schedule, from average daily distance
 *     tags: [AI Prediction]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: vehicleId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Maintenance forecast generated successfully }
 */
router.get(
  '/maintenance/:vehicleId',
  protect,
  requirePermission('prediction:read'),
  validate(predictionValidator.vehicleIdParam),
  predictionController.maintenanceForecast
);

/**
 * @swagger
 * /predictions/theft-risk:
 *   get:
 *     summary: Fleet-wide theft risk listing, sorted by risk score descending
 *     tags: [AI Prediction]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: company
 *         schema: { type: string }
 *         description: super_admin only
 *     responses:
 *       200: { description: Fleet theft risk listing generated successfully }
 */
router.get(
  '/theft-risk',
  protect,
  requirePermission('prediction:read'),
  validate(predictionValidator.theftRiskFleet),
  predictionController.theftRiskFleet
);

/**
 * @swagger
 * /predictions/theft-risk/{vehicleId}:
 *   get:
 *     summary: Theft risk score for a single vehicle (severity-weighted alert history)
 *     tags: [AI Prediction]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: vehicleId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Theft risk score generated successfully }
 */
router.get(
  '/theft-risk/:vehicleId',
  protect,
  requirePermission('prediction:read'),
  validate(predictionValidator.vehicleIdParam),
  predictionController.theftRiskForVehicle
);

module.exports = router;
