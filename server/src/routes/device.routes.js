const express = require('express');
const deviceController = require('../controllers/device.controller');
const validate = require('../validators/validate');
const deviceValidator = require('../validators/device.validator');
const { protect } = require('../middleware/authenticate');
const { requirePermission } = require('../middleware/rbac');

const router = express.Router();

/**
 * @swagger
 * /devices:
 *   post:
 *     summary: Register an IoT device into inventory (device:manage)
 *     tags: [IoT Device Management]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [deviceType, serialNumber]
 *             properties:
 *               deviceType: { type: string, enum: [gps_tracker, fuel_sensor, combined, obd_dongle] }
 *               serialNumber: { type: string }
 *               imei: { type: string }
 *               simNumber: { type: string }
 *               manufacturer: { type: string }
 *               model: { type: string }
 *               firmwareVersion: { type: string }
 *     responses:
 *       201: { description: Device registered successfully }
 *   get:
 *     summary: List devices (device:read, company-scoped unless super_admin)
 *     tags: [IoT Device Management]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Devices fetched successfully }
 */
router
  .route('/')
  .post(protect, requirePermission('device:manage'), validate(deviceValidator.create), deviceController.create)
  .get(protect, requirePermission('device:read'), validate(deviceValidator.list), deviceController.list);

/**
 * @swagger
 * /devices/{id}:
 *   get:
 *     summary: Get a device by ID
 *     tags: [IoT Device Management]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Device fetched successfully }
 *   patch:
 *     summary: Update a device (status excludes decommissioned)
 *     tags: [IoT Device Management]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Device updated successfully }
 *   delete:
 *     summary: Decommission (soft-delete) a device
 *     tags: [IoT Device Management]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Device decommissioned successfully }
 */
router
  .route('/:id')
  .get(protect, requirePermission('device:read'), validate(deviceValidator.idParam), deviceController.getById)
  .patch(
    protect,
    requirePermission('device:manage'),
    validate(deviceValidator.update),
    deviceController.update
  )
  .delete(
    protect,
    requirePermission('device:manage'),
    validate(deviceValidator.idParam),
    deviceController.decommission
  );

/**
 * @swagger
 * /devices/{id}/reactivate:
 *   patch:
 *     summary: Reactivate a decommissioned device
 *     tags: [IoT Device Management]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Device reactivated successfully }
 */
router.patch(
  '/:id/reactivate',
  protect,
  requirePermission('device:manage'),
  validate(deviceValidator.idParam),
  deviceController.reactivate
);

/**
 * @swagger
 * /devices/{id}/install:
 *   post:
 *     summary: Install this device into a vehicle
 *     tags: [IoT Device Management]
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
 *             required: [vehicleId]
 *             properties:
 *               vehicleId: { type: string }
 *     responses:
 *       200: { description: Device installed successfully }
 *       409: { description: Device already installed elsewhere }
 */
router.post(
  '/:id/install',
  protect,
  requirePermission('device:manage'),
  validate(deviceValidator.install),
  deviceController.install
);

/**
 * @swagger
 * /devices/{id}/uninstall:
 *   post:
 *     summary: Remove this device from its vehicle
 *     tags: [IoT Device Management]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Device uninstalled successfully }
 */
router.post(
  '/:id/uninstall',
  protect,
  requirePermission('device:manage'),
  validate(deviceValidator.idParam),
  deviceController.uninstall
);

/**
 * @swagger
 * /devices/{id}/api-key:
 *   post:
 *     summary: Generate (rotate) this device's API key — shown once, never retrievable again
 *     tags: [IoT Device Management]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: API key generated }
 */
router.post(
  '/:id/api-key',
  protect,
  requirePermission('device:manage'),
  validate(deviceValidator.idParam),
  deviceController.generateApiKey
);

module.exports = router;
