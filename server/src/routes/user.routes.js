const express = require('express');
const userController = require('../controllers/user.controller');
const validate = require('../validators/validate');
const userValidator = require('../validators/user.validator');
const { protect } = require('../middleware/authenticate');
const { restrictTo, requirePermission } = require('../middleware/rbac');
const { ROLES } = require('../constants/roles');

const router = express.Router();

/**
 * @swagger
 * /users:
 *   post:
 *     summary: Invite a fleet_manager, driver, or viewer (super_admin/company_admin)
 *     tags: [User Management]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, role]
 *             properties:
 *               name: { type: string }
 *               email: { type: string }
 *               role: { type: string, enum: [fleet_manager, driver, viewer] }
 *               phone: { type: string }
 *               company: { type: string, description: "Required only when the caller is super_admin" }
 *     responses:
 *       201: { description: User invited successfully }
 *       409: { description: Email already registered }
 *   get:
 *     summary: List users (company-scoped unless super_admin)
 *     tags: [User Management]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Users fetched successfully }
 */
router
  .route('/')
  .post(protect, restrictTo(ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN), validate(userValidator.create), userController.create)
  .get(protect, requirePermission('user:read'), validate(userValidator.list), userController.list);

/**
 * @swagger
 * /users/{id}:
 *   get:
 *     summary: Get a user by ID (self, or user:read + same company)
 *     tags: [User Management]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: User fetched successfully }
 *   patch:
 *     summary: Update a user (self can edit name/phone; user:manage can also edit role/isActive)
 *     tags: [User Management]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: User updated successfully }
 *   delete:
 *     summary: Deactivate a user (user:manage, same company, not self, not an admin account)
 *     tags: [User Management]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: User deactivated successfully }
 */
router
  .route('/:id')
  .get(protect, validate(userValidator.idParam), userController.getById)
  .patch(protect, validate(userValidator.update), userController.update)
  .delete(
    protect,
    restrictTo(ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN),
    validate(userValidator.idParam),
    userController.deactivate
  );

/**
 * @swagger
 * /users/{id}/reactivate:
 *   patch:
 *     summary: Reactivate a deactivated user
 *     tags: [User Management]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: User reactivated successfully }
 */
router.patch(
  '/:id/reactivate',
  protect,
  restrictTo(ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN),
  validate(userValidator.idParam),
  userController.reactivate
);

module.exports = router;
