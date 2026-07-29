const express = require('express');
const geofenceController = require('../controllers/geofence.controller');
const validate = require('../validators/validate');
const geofenceValidator = require('../validators/geofence.validator');
const { protect } = require('../middleware/authenticate');
const { requirePermission } = require('../middleware/rbac');

const router = express.Router();

/**
 * @swagger
 * /geofences:
 *   post:
 *     summary: Create a geofence (circle or polygon)
 *     tags: [Geofence]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, type]
 *             properties:
 *               name: { type: string }
 *               type: { type: string, enum: [circle, polygon] }
 *               center: { type: object }
 *               radiusKm: { type: number }
 *               polygon: { type: array, items: { type: object } }
 *               appliesTo: { type: string, enum: [all_vehicles, specific_vehicles] }
 *               vehicles: { type: array, items: { type: string } }
 *               alertOn: { type: string, enum: [enter, exit, both] }
 *     responses:
 *       201: { description: Geofence created successfully }
 *   get:
 *     summary: List geofences (company-scoped unless super_admin)
 *     tags: [Geofence]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Geofences fetched successfully }
 */
router
  .route('/')
  .post(protect, requirePermission('geofence:manage'), validate(geofenceValidator.create), geofenceController.create)
  .get(protect, requirePermission('geofence:read'), validate(geofenceValidator.list), geofenceController.list);

/**
 * @swagger
 * /geofences/{id}:
 *   get:
 *     summary: Get a geofence by ID
 *     tags: [Geofence]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Geofence fetched successfully }
 *   patch:
 *     summary: Update a geofence
 *     tags: [Geofence]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Geofence updated successfully }
 *   delete:
 *     summary: Deactivate (soft-delete) a geofence
 *     tags: [Geofence]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Geofence deactivated successfully }
 */
router
  .route('/:id')
  .get(protect, requirePermission('geofence:read'), validate(geofenceValidator.idParam), geofenceController.getById)
  .patch(
    protect,
    requirePermission('geofence:manage'),
    validate(geofenceValidator.update),
    geofenceController.update
  )
  .delete(
    protect,
    requirePermission('geofence:manage'),
    validate(geofenceValidator.idParam),
    geofenceController.deactivate
  );

/**
 * @swagger
 * /geofences/{id}/reactivate:
 *   patch:
 *     summary: Reactivate a deactivated geofence
 *     tags: [Geofence]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Geofence reactivated successfully }
 */
router.patch(
  '/:id/reactivate',
  protect,
  requirePermission('geofence:manage'),
  validate(geofenceValidator.idParam),
  geofenceController.reactivate
);

/**
 * @swagger
 * /geofences/{id}/events:
 *   get:
 *     summary: List crossing history (enter/exit) for a geofence
 *     tags: [Geofence]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: eventType
 *         schema: { type: string, enum: [enter, exit] }
 *     responses:
 *       200: { description: Geofence events fetched successfully }
 */
router.get(
  '/:id/events',
  protect,
  requirePermission('geofence:read'),
  validate(geofenceValidator.listEvents),
  geofenceController.listEvents
);

module.exports = router;
