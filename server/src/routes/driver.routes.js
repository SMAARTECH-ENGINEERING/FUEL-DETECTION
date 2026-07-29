const express = require('express');
const driverController = require('../controllers/driver.controller');
const validate = require('../validators/validate');
const driverValidator = require('../validators/driver.validator');
const { protect } = require('../middleware/authenticate');
const { requirePermission } = require('../middleware/rbac');
const { createUploader } = require('../middleware/upload');

const router = express.Router();
const uploadDriverPhoto = createUploader('drivers').single('photo');

/**
 * @swagger
 * /drivers:
 *   post:
 *     summary: Create a driver profile for an existing driver-role user
 *     tags: [Driver Management]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [userId, licenseNumber, licenseExpiry]
 *             properties:
 *               userId: { type: string }
 *               licenseNumber: { type: string }
 *               licenseClass: { type: string }
 *               licenseExpiry: { type: string, format: date }
 *               dateOfBirth: { type: string, format: date }
 *               address: { type: object }
 *               emergencyContact: { type: object }
 *     responses:
 *       201: { description: Driver profile created successfully }
 *       409: { description: This user already has a driver profile }
 *   get:
 *     summary: List driver profiles (company-scoped unless super_admin)
 *     tags: [Driver Management]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Drivers fetched successfully }
 */
router
  .route('/')
  .post(protect, requirePermission('driver:manage'), validate(driverValidator.create), driverController.create)
  .get(protect, requirePermission('driver:read'), validate(driverValidator.list), driverController.list);

/**
 * @swagger
 * /drivers/{id}:
 *   get:
 *     summary: Get a driver profile (self, or driver:read + same company)
 *     tags: [Driver Management]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Driver fetched successfully }
 *   patch:
 *     summary: Update a driver profile (driver:manage only, no self-edit)
 *     tags: [Driver Management]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Driver updated successfully }
 *   delete:
 *     summary: Terminate (soft-delete) a driver profile
 *     tags: [Driver Management]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Driver terminated successfully }
 */
router
  .route('/:id')
  .get(protect, validate(driverValidator.idParam), driverController.getById)
  .patch(
    protect,
    requirePermission('driver:manage'),
    validate(driverValidator.update),
    driverController.update
  )
  .delete(
    protect,
    requirePermission('driver:manage'),
    validate(driverValidator.idParam),
    driverController.terminate
  );

/**
 * @swagger
 * /drivers/{id}/reactivate:
 *   patch:
 *     summary: Reactivate a terminated/suspended/on-leave driver
 *     tags: [Driver Management]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Driver reactivated successfully }
 */
router.patch(
  '/:id/reactivate',
  protect,
  requirePermission('driver:manage'),
  validate(driverValidator.idParam),
  driverController.reactivate
);

/**
 * @swagger
 * /drivers/{id}/photo:
 *   post:
 *     summary: Upload a driver's profile photo
 *     tags: [Driver Management]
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
 *       200: { description: Driver photo uploaded successfully }
 */
router.post(
  '/:id/photo',
  protect,
  requirePermission('driver:manage'),
  validate(driverValidator.idParam),
  uploadDriverPhoto,
  driverController.uploadPhoto
);

module.exports = router;
