const express = require('express');
const roleController = require('../controllers/role.controller');
const { protect } = require('../middleware/authenticate');
const { restrictTo } = require('../middleware/rbac');
const { ROLES } = require('../constants/roles');

const router = express.Router();

/**
 * @swagger
 * /roles:
 *   get:
 *     summary: List all roles with their full permission sets
 *     tags: [Roles & Permissions]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Roles fetched successfully }
 *       403: { description: Insufficient role }
 */
router.get('/', protect, restrictTo(ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN), roleController.getAllRoles);

/**
 * @swagger
 * /roles/me/permissions:
 *   get:
 *     summary: Get the current user's role and resolved permissions
 *     tags: [Roles & Permissions]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Permissions fetched successfully }
 */
router.get('/me/permissions', protect, roleController.getMyPermissions);

module.exports = router;
