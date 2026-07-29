const express = require('express');
const reportController = require('../controllers/report.controller');
const validate = require('../validators/validate');
const reportValidator = require('../validators/report.validator');
const { protect } = require('../middleware/authenticate');
const { requirePermission } = require('../middleware/rbac');

const router = express.Router();

/**
 * @swagger
 * /reports/fleet-summary:
 *   get:
 *     summary: Fleet-wide summary across vehicles, trips, fuel, theft, maintenance, and alerts
 *     tags: [Reports]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: company
 *         schema: { type: string }
 *         description: super_admin only
 *       - in: query
 *         name: vehicle
 *         schema: { type: string }
 *       - in: query
 *         name: from
 *         schema: { type: string, format: date-time }
 *       - in: query
 *         name: to
 *         schema: { type: string, format: date-time }
 *       - in: query
 *         name: format
 *         schema: { type: string, enum: [json, csv] }
 *     responses:
 *       200: { description: Fleet summary report generated successfully }
 */
router.get(
  '/fleet-summary',
  protect,
  requirePermission('report:read'),
  validate(reportValidator.reportQuery),
  reportController.fleetSummary
);

/**
 * @swagger
 * /reports/trips:
 *   get:
 *     summary: Trip/utilization report (count, distance, duration, per-vehicle breakdown)
 *     tags: [Reports]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: company
 *         schema: { type: string }
 *         description: super_admin only
 *       - in: query
 *         name: vehicle
 *         schema: { type: string }
 *       - in: query
 *         name: from
 *         schema: { type: string, format: date-time }
 *       - in: query
 *         name: to
 *         schema: { type: string, format: date-time }
 *       - in: query
 *         name: format
 *         schema: { type: string, enum: [json, csv] }
 *     responses:
 *       200: { description: Trips report generated successfully }
 */
router.get(
  '/trips',
  protect,
  requirePermission('report:read'),
  validate(reportValidator.reportQuery),
  reportController.trips
);

/**
 * @swagger
 * /reports/fuel:
 *   get:
 *     summary: Fuel consumption report (refuel/drop volumes, per-vehicle breakdown)
 *     tags: [Reports]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: company
 *         schema: { type: string }
 *         description: super_admin only
 *       - in: query
 *         name: vehicle
 *         schema: { type: string }
 *       - in: query
 *         name: from
 *         schema: { type: string, format: date-time }
 *       - in: query
 *         name: to
 *         schema: { type: string, format: date-time }
 *       - in: query
 *         name: format
 *         schema: { type: string, enum: [json, csv] }
 *     responses:
 *       200: { description: Fuel report generated successfully }
 */
router.get('/fuel', protect, requirePermission('report:read'), validate(reportValidator.reportQuery), reportController.fuel);

/**
 * @swagger
 * /reports/theft:
 *   get:
 *     summary: Theft/security report (counts by severity/status, estimated liters lost)
 *     tags: [Reports]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: company
 *         schema: { type: string }
 *         description: super_admin only
 *       - in: query
 *         name: vehicle
 *         schema: { type: string }
 *       - in: query
 *         name: from
 *         schema: { type: string, format: date-time }
 *       - in: query
 *         name: to
 *         schema: { type: string, format: date-time }
 *       - in: query
 *         name: format
 *         schema: { type: string, enum: [json, csv] }
 *     responses:
 *       200: { description: Theft report generated successfully }
 */
router.get(
  '/theft',
  protect,
  requirePermission('report:read'),
  validate(reportValidator.reportQuery),
  reportController.theft
);

/**
 * @swagger
 * /reports/maintenance:
 *   get:
 *     summary: Maintenance report (completed-service costs/counts, plus a live due/overdue snapshot)
 *     tags: [Reports]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: company
 *         schema: { type: string }
 *         description: super_admin only
 *       - in: query
 *         name: vehicle
 *         schema: { type: string }
 *       - in: query
 *         name: from
 *         schema: { type: string, format: date-time }
 *       - in: query
 *         name: to
 *         schema: { type: string, format: date-time }
 *       - in: query
 *         name: format
 *         schema: { type: string, enum: [json, csv] }
 *     responses:
 *       200: { description: Maintenance report generated successfully }
 */
router.get(
  '/maintenance',
  protect,
  requirePermission('report:read'),
  validate(reportValidator.reportQuery),
  reportController.maintenance
);

/**
 * @swagger
 * /reports/alerts:
 *   get:
 *     summary: Unified alert report across all sources (theft, geofence, maintenance)
 *     tags: [Reports]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: company
 *         schema: { type: string }
 *         description: super_admin only
 *       - in: query
 *         name: vehicle
 *         schema: { type: string }
 *       - in: query
 *         name: from
 *         schema: { type: string, format: date-time }
 *       - in: query
 *         name: to
 *         schema: { type: string, format: date-time }
 *       - in: query
 *         name: format
 *         schema: { type: string, enum: [json, csv] }
 *     responses:
 *       200: { description: Alerts report generated successfully }
 */
router.get(
  '/alerts',
  protect,
  requirePermission('report:read'),
  validate(reportValidator.reportQuery),
  reportController.alerts
);

module.exports = router;
