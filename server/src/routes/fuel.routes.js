const express = require('express');
const fuelController = require('../controllers/fuel.controller');
const validate = require('../validators/validate');
const fuelValidator = require('../validators/fuel.validator');
const { protect } = require('../middleware/authenticate');
const { requirePermission } = require('../middleware/rbac');

const router = express.Router();

/**
 * @swagger
 * /fuel/vehicles/{vehicleId}/current:
 *   get:
 *     summary: Current fuel level (percent + liters) for one vehicle
 *     tags: [Fuel Monitoring]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: vehicleId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Current fuel level fetched successfully }
 */
router.get(
  '/vehicles/:vehicleId/current',
  protect,
  requirePermission('fuel:read'),
  validate(fuelValidator.vehicleIdParam),
  fuelController.getCurrentLevel
);

/**
 * @swagger
 * /fuel/vehicles/{vehicleId}/history:
 *   get:
 *     summary: Fuel level readings over time for one vehicle
 *     tags: [Fuel Monitoring]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: vehicleId
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: timestamp[gte]
 *         schema: { type: string, format: date-time }
 *       - in: query
 *         name: timestamp[lte]
 *         schema: { type: string, format: date-time }
 *     responses:
 *       200: { description: Fuel level history fetched successfully }
 */
router.get(
  '/vehicles/:vehicleId/history',
  protect,
  requirePermission('fuel:read'),
  validate(fuelValidator.history),
  fuelController.getHistory
);

/**
 * @swagger
 * /fuel/vehicles/{vehicleId}/events:
 *   get:
 *     summary: Detected refuel/drop events for one vehicle (a raw signal, not a theft judgment)
 *     tags: [Fuel Monitoring]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: vehicleId
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: type
 *         schema: { type: string, enum: [refuel, drop] }
 *     responses:
 *       200: { description: Fuel events fetched successfully }
 */
router.get(
  '/vehicles/:vehicleId/events',
  protect,
  requirePermission('fuel:read'),
  validate(fuelValidator.events),
  fuelController.getEvents
);

/**
 * @swagger
 * /fuel/vehicles/{vehicleId}/consumption:
 *   get:
 *     summary: Fuel consumption summary over a period (liters, and L/100km if odometer data is available)
 *     tags: [Fuel Monitoring]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: vehicleId
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: timestamp[gte]
 *         schema: { type: string, format: date-time }
 *       - in: query
 *         name: timestamp[lte]
 *         schema: { type: string, format: date-time }
 *     responses:
 *       200: { description: Fuel consumption fetched successfully }
 */
router.get(
  '/vehicles/:vehicleId/consumption',
  protect,
  requirePermission('fuel:read'),
  validate(fuelValidator.consumption),
  fuelController.getConsumption
);

module.exports = router;
