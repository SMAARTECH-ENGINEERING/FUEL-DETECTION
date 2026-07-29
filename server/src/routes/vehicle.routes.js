const express = require('express');
const vehicleController = require('../controllers/vehicle.controller');
const validate = require('../validators/validate');
const vehicleValidator = require('../validators/vehicle.validator');
const { protect } = require('../middleware/authenticate');
const { requirePermission } = require('../middleware/rbac');
const { createUploader } = require('../middleware/upload');

const router = express.Router();
const uploadVehiclePhoto = createUploader('vehicles').single('photo');

/**
 * @swagger
 * /vehicles:
 *   post:
 *     summary: Create a vehicle
 *     tags: [Vehicle Management]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [registrationNumber, make, model, year, fuelType, fuelTankCapacity]
 *             properties:
 *               registrationNumber: { type: string }
 *               vin: { type: string }
 *               make: { type: string }
 *               model: { type: string }
 *               year: { type: integer }
 *               color: { type: string }
 *               fuelType: { type: string, enum: [petrol, diesel, cng, electric, hybrid] }
 *               fuelTankCapacity: { type: number }
 *     responses:
 *       201: { description: Vehicle created successfully }
 *   get:
 *     summary: List vehicles (company-scoped unless super_admin)
 *     tags: [Vehicle Management]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Vehicles fetched successfully }
 */
router
  .route('/')
  .post(protect, requirePermission('vehicle:manage'), validate(vehicleValidator.create), vehicleController.create)
  .get(protect, requirePermission('vehicle:read'), validate(vehicleValidator.list), vehicleController.list);

/**
 * @swagger
 * /vehicles/{id}:
 *   get:
 *     summary: Get a vehicle by ID
 *     tags: [Vehicle Management]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Vehicle fetched successfully }
 *   patch:
 *     summary: Update a vehicle (operational fields only; not driver assignment)
 *     tags: [Vehicle Management]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Vehicle updated successfully }
 *   delete:
 *     summary: Retire (soft-delete) a vehicle
 *     tags: [Vehicle Management]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Vehicle retired successfully }
 */
router
  .route('/:id')
  .get(protect, requirePermission('vehicle:read'), validate(vehicleValidator.idParam), vehicleController.getById)
  .patch(
    protect,
    requirePermission('vehicle:manage'),
    validate(vehicleValidator.update),
    vehicleController.update
  )
  .delete(
    protect,
    requirePermission('vehicle:manage'),
    validate(vehicleValidator.idParam),
    vehicleController.retire
  );

/**
 * @swagger
 * /vehicles/{id}/reactivate:
 *   patch:
 *     summary: Reactivate a retired vehicle
 *     tags: [Vehicle Management]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Vehicle reactivated successfully }
 */
router.patch(
  '/:id/reactivate',
  protect,
  requirePermission('vehicle:manage'),
  validate(vehicleValidator.idParam),
  vehicleController.reactivate
);

/**
 * @swagger
 * /vehicles/{id}/assign-driver:
 *   post:
 *     summary: Assign a driver to this vehicle (updates both sides)
 *     tags: [Vehicle Management]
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
 *             required: [driverId]
 *             properties:
 *               driverId: { type: string }
 *     responses:
 *       200: { description: Driver assigned successfully }
 *       409: { description: Vehicle or driver already assigned elsewhere }
 */
router.post(
  '/:id/assign-driver',
  protect,
  requirePermission('vehicle:manage'),
  validate(vehicleValidator.assignDriver),
  vehicleController.assignDriver
);

/**
 * @swagger
 * /vehicles/{id}/unassign-driver:
 *   post:
 *     summary: Clear this vehicle's driver assignment (updates both sides)
 *     tags: [Vehicle Management]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Driver unassigned successfully }
 */
router.post(
  '/:id/unassign-driver',
  protect,
  requirePermission('vehicle:manage'),
  validate(vehicleValidator.idParam),
  vehicleController.unassignDriver
);

/**
 * @swagger
 * /vehicles/{id}/photo:
 *   post:
 *     summary: Upload a vehicle photo
 *     tags: [Vehicle Management]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               photo: { type: string, format: binary }
 *     responses:
 *       200: { description: Vehicle photo uploaded successfully }
 */
router.post(
  '/:id/photo',
  protect,
  requirePermission('vehicle:manage'),
  validate(vehicleValidator.idParam),
  uploadVehiclePhoto,
  vehicleController.uploadPhoto
);

module.exports = router;
