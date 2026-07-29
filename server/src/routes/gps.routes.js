const express = require('express');
const gpsController = require('../controllers/gps.controller');
const validate = require('../validators/validate');
const gpsValidator = require('../validators/gps.validator');
const { protect } = require('../middleware/authenticate');
const { requirePermission } = require('../middleware/rbac');

const router = express.Router();

/**
 * @swagger
 * /gps/fleet:
 *   get:
 *     summary: Current location of every vehicle in the company (one reading per vehicle)
 *     tags: [GPS Tracking]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Fleet locations fetched successfully }
 */
router.get('/fleet', protect, requirePermission('gps:read'), gpsController.getFleetLocations);

/**
 * @swagger
 * /gps/vehicles/{vehicleId}/current:
 *   get:
 *     summary: Current (latest) location for one vehicle
 *     tags: [GPS Tracking]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: vehicleId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Current location fetched successfully }
 *       404: { description: No GPS location found for this vehicle }
 */
router.get(
  '/vehicles/:vehicleId/current',
  protect,
  requirePermission('gps:read'),
  validate(gpsValidator.vehicleIdParam),
  gpsController.getCurrentLocation
);

/**
 * @swagger
 * /gps/vehicles/{vehicleId}/history:
 *   get:
 *     summary: Location history (breadcrumb trail) for one vehicle
 *     tags: [GPS Tracking]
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
 *       200: { description: Location history fetched successfully }
 */
router.get(
  '/vehicles/:vehicleId/history',
  protect,
  requirePermission('gps:read'),
  validate(gpsValidator.history),
  gpsController.getHistory
);

module.exports = router;
