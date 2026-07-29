const express = require('express');
const dashboardController = require('../controllers/dashboard.controller');
const validate = require('../validators/validate');
const dashboardValidator = require('../validators/dashboard.validator');
const { protect } = require('../middleware/authenticate');
const { requirePermission } = require('../middleware/rbac');

const router = express.Router();

/**
 * @swagger
 * /dashboard/overview:
 *   get:
 *     summary: Live fleet KPI snapshot (vehicles, devices, alerts, today's activity)
 *     tags: [Dashboard]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: company
 *         schema: { type: string }
 *         description: super_admin only
 *     responses:
 *       200: { description: Dashboard overview fetched successfully }
 */
router.get(
  '/overview',
  protect,
  requirePermission('dashboard:read'),
  validate(dashboardValidator.overview),
  dashboardController.overview
);

/**
 * @swagger
 * /dashboard/trends:
 *   get:
 *     summary: Per-day trip/fuel/alert time series for charting
 *     tags: [Dashboard]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: company
 *         schema: { type: string }
 *         description: super_admin only
 *       - in: query
 *         name: days
 *         schema: { type: integer, minimum: 1, maximum: 90, default: 7 }
 *     responses:
 *       200: { description: Dashboard trends fetched successfully }
 */
router.get(
  '/trends',
  protect,
  requirePermission('dashboard:read'),
  validate(dashboardValidator.trends),
  dashboardController.trends
);

/**
 * @swagger
 * /dashboard/vehicles:
 *   get:
 *     summary: Live per-vehicle grid (location, fuel level, trip status, maintenance due, connectivity)
 *     tags: [Dashboard]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: company
 *         schema: { type: string }
 *         description: super_admin only
 *     responses:
 *       200: { description: Dashboard vehicle overview fetched successfully }
 */
router.get(
  '/vehicles',
  protect,
  requirePermission('dashboard:read'),
  validate(dashboardValidator.overview),
  dashboardController.vehicles
);

module.exports = router;
