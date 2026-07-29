const express = require('express');
const tripController = require('../controllers/trip.controller');
const validate = require('../validators/validate');
const tripValidator = require('../validators/trip.validator');
const { protect } = require('../middleware/authenticate');
const { requirePermission } = require('../middleware/rbac');

const router = express.Router();

/**
 * @swagger
 * /trips:
 *   get:
 *     summary: List trips (self-scoped to own trips for driver; company-scoped otherwise)
 *     tags: [Trip Management]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: vehicle
 *         schema: { type: string }
 *       - in: query
 *         name: driver
 *         schema: { type: string }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [in_progress, completed] }
 *     responses:
 *       200: { description: Trips fetched successfully }
 */
router.get('/', protect, requirePermission('trip:read'), validate(tripValidator.list), tripController.list);

/**
 * @swagger
 * /trips/vehicles/{vehicleId}/current:
 *   get:
 *     summary: Get the current in-progress trip for a vehicle, if any
 *     tags: [Trip Management]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: vehicleId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Current trip fetched successfully }
 *       404: { description: This vehicle is not currently on a trip }
 */
router.get(
  '/vehicles/:vehicleId/current',
  protect,
  requirePermission('trip:read'),
  validate(tripValidator.vehicleIdParam),
  tripController.getCurrentTrip
);

/**
 * @swagger
 * /trips/{id}:
 *   get:
 *     summary: Get a trip by ID (self-scoped for driver)
 *     tags: [Trip Management]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Trip fetched successfully }
 */
router.get('/:id', protect, requirePermission('trip:read'), validate(tripValidator.idParam), tripController.getById);

module.exports = router;
