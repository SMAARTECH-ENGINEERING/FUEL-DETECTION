const express = require('express');
const scheduleController = require('../controllers/maintenanceSchedule.controller');
const recordController = require('../controllers/maintenanceRecord.controller');
const validate = require('../validators/validate');
const maintenanceValidator = require('../validators/maintenance.validator');
const { protect } = require('../middleware/authenticate');
const { requirePermission } = require('../middleware/rbac');

const router = express.Router();

/**
 * @swagger
 * /maintenance/schedules:
 *   post:
 *     summary: Create a recurring maintenance schedule for a vehicle
 *     tags: [Maintenance]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [vehicle, type]
 *             properties:
 *               vehicle: { type: string }
 *               type: { type: string, enum: [oil_change, tire_rotation, brake_service, battery_replacement, inspection, filter_replacement, coolant_flush, transmission_service, other] }
 *               intervalKm: { type: number }
 *               intervalDays: { type: number }
 *               lastServiceOdometer: { type: number }
 *               lastServiceDate: { type: string, format: date-time }
 *     responses:
 *       201: { description: Maintenance schedule created successfully }
 *   get:
 *     summary: List maintenance schedules (company-scoped unless super_admin)
 *     tags: [Maintenance]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Maintenance schedules fetched successfully }
 */
router
  .route('/schedules')
  .post(
    protect,
    requirePermission('maintenance:manage'),
    validate(maintenanceValidator.createSchedule),
    scheduleController.create
  )
  .get(
    protect,
    requirePermission('maintenance:read'),
    validate(maintenanceValidator.listSchedules),
    scheduleController.list
  );

/**
 * @swagger
 * /maintenance/schedules/due:
 *   get:
 *     summary: List schedules already flagged due/overdue by the detector
 *     tags: [Maintenance]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Due maintenance schedules fetched successfully }
 */
router.get('/schedules/due', protect, requirePermission('maintenance:read'), scheduleController.listDue);

/**
 * @swagger
 * /maintenance/schedules/{id}:
 *   get:
 *     summary: Get a maintenance schedule by ID
 *     tags: [Maintenance]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Maintenance schedule fetched successfully }
 *   patch:
 *     summary: Update a maintenance schedule
 *     tags: [Maintenance]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Maintenance schedule updated successfully }
 *   delete:
 *     summary: Deactivate (soft-delete) a maintenance schedule
 *     tags: [Maintenance]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Maintenance schedule deactivated successfully }
 */
router
  .route('/schedules/:id')
  .get(
    protect,
    requirePermission('maintenance:read'),
    validate(maintenanceValidator.idParam),
    scheduleController.getById
  )
  .patch(
    protect,
    requirePermission('maintenance:manage'),
    validate(maintenanceValidator.updateSchedule),
    scheduleController.update
  )
  .delete(
    protect,
    requirePermission('maintenance:manage'),
    validate(maintenanceValidator.idParam),
    scheduleController.deactivate
  );

/**
 * @swagger
 * /maintenance/schedules/{id}/reactivate:
 *   patch:
 *     summary: Reactivate a deactivated maintenance schedule
 *     tags: [Maintenance]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Maintenance schedule reactivated successfully }
 */
router.patch(
  '/schedules/:id/reactivate',
  protect,
  requirePermission('maintenance:manage'),
  validate(maintenanceValidator.idParam),
  scheduleController.reactivate
);

/**
 * @swagger
 * /maintenance/records:
 *   post:
 *     summary: Log a completed maintenance service
 *     tags: [Maintenance]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [vehicle, type, serviceDate, odometerAtService]
 *             properties:
 *               vehicle: { type: string }
 *               schedule: { type: string }
 *               type: { type: string }
 *               serviceDate: { type: string, format: date-time }
 *               odometerAtService: { type: number }
 *               cost: { type: number }
 *               vendor: { type: string }
 *     responses:
 *       201: { description: Maintenance record logged successfully }
 *   get:
 *     summary: List maintenance records (company-scoped unless super_admin)
 *     tags: [Maintenance]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Maintenance records fetched successfully }
 */
router
  .route('/records')
  .post(
    protect,
    requirePermission('maintenance:manage'),
    validate(maintenanceValidator.createRecord),
    recordController.create
  )
  .get(protect, requirePermission('maintenance:read'), validate(maintenanceValidator.listRecords), recordController.list);

/**
 * @swagger
 * /maintenance/records/{id}:
 *   get:
 *     summary: Get a maintenance record by ID
 *     tags: [Maintenance]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Maintenance record fetched successfully }
 */
router.get(
  '/records/:id',
  protect,
  requirePermission('maintenance:read'),
  validate(maintenanceValidator.idParam),
  recordController.getById
);

module.exports = router;
