const express = require('express');
const companyController = require('../controllers/company.controller');
const validate = require('../validators/validate');
const companyValidator = require('../validators/company.validator');
const { protect } = require('../middleware/authenticate');
const { restrictTo, requirePermission, attachCompanyScope } = require('../middleware/rbac');
const { ROLES } = require('../constants/roles');

const router = express.Router();

/**
 * @swagger
 * /companies:
 *   post:
 *     summary: Create the caller's company (company_admin, one-time)
 *     tags: [Company Management]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email]
 *             properties:
 *               name: { type: string }
 *               email: { type: string }
 *               phone: { type: string }
 *               registrationNumber: { type: string }
 *               industry: { type: string }
 *               address: { type: object }
 *     responses:
 *       201: { description: Company created successfully }
 *       409: { description: Account already has a company }
 *   get:
 *     summary: List all companies (super_admin only)
 *     tags: [Company Management]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer }
 *       - in: query
 *         name: limit
 *         schema: { type: integer }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *       - in: query
 *         name: sort
 *         schema: { type: string }
 *       - in: query
 *         name: isActive
 *         schema: { type: boolean }
 *       - in: query
 *         name: subscriptionPlan
 *         schema: { type: string }
 *     responses:
 *       200: { description: Companies fetched successfully }
 */
router
  .route('/')
  .post(protect, restrictTo(ROLES.COMPANY_ADMIN), validate(companyValidator.create), companyController.create)
  .get(protect, restrictTo(ROLES.SUPER_ADMIN), validate(companyValidator.list), companyController.list);

/**
 * @swagger
 * /companies/{id}:
 *   get:
 *     summary: Get a company by ID (own company unless super_admin)
 *     tags: [Company Management]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Company fetched successfully }
 *       403: { description: Not your company }
 *       404: { description: Company not found }
 *   patch:
 *     summary: Update a company (own company unless super_admin)
 *     tags: [Company Management]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Company updated successfully }
 *   delete:
 *     summary: Deactivate (soft-delete) a company (super_admin only)
 *     tags: [Company Management]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Company deactivated successfully }
 */
router
  .route('/:id')
  .get(
    protect,
    attachCompanyScope,
    requirePermission('company:read'),
    validate(companyValidator.idParam),
    companyController.getById
  )
  .patch(
    protect,
    attachCompanyScope,
    requirePermission('company:update'),
    validate(companyValidator.update),
    companyController.update
  )
  .delete(
    protect,
    restrictTo(ROLES.SUPER_ADMIN),
    validate(companyValidator.idParam),
    companyController.deactivate
  );

/**
 * @swagger
 * /companies/{id}/reactivate:
 *   patch:
 *     summary: Reactivate a deactivated company (super_admin only)
 *     tags: [Company Management]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Company reactivated successfully }
 */
router.patch(
  '/:id/reactivate',
  protect,
  restrictTo(ROLES.SUPER_ADMIN),
  validate(companyValidator.idParam),
  companyController.reactivate
);

module.exports = router;
