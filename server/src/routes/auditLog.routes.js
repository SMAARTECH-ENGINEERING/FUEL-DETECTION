const express = require('express');
const auditLogController = require('../controllers/auditLog.controller');
const validate = require('../validators/validate');
const auditLogValidator = require('../validators/auditLog.validator');
const { protect } = require('../middleware/authenticate');
const { requirePermission } = require('../middleware/rbac');

const router = express.Router();

/**
 * @swagger
 * /audit-logs:
 *   get:
 *     summary: List audit log entries (company-scoped unless super_admin) — read-only, no create/update/delete
 *     tags: [Audit Logs]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: user
 *         schema: { type: string }
 *       - in: query
 *         name: resource
 *         schema: { type: string }
 *       - in: query
 *         name: action
 *         schema: { type: string, enum: [create, update, delete, login, login_failed, register, logout] }
 *     responses:
 *       200: { description: Audit logs fetched successfully }
 */
router.get('/', protect, requirePermission('auditLog:read'), validate(auditLogValidator.list), auditLogController.list);

/**
 * @swagger
 * /audit-logs/{id}:
 *   get:
 *     summary: Get a single audit log entry
 *     tags: [Audit Logs]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Audit log entry fetched successfully }
 */
router.get(
  '/:id',
  protect,
  requirePermission('auditLog:read'),
  validate(auditLogValidator.idParam),
  auditLogController.getById
);

module.exports = router;
