const express = require('express');
const subscriptionController = require('../controllers/subscription.controller');
const validate = require('../validators/validate');
const subscriptionValidator = require('../validators/subscription.validator');
const { protect } = require('../middleware/authenticate');
const { requirePermission } = require('../middleware/rbac');

const router = express.Router();

/**
 * @swagger
 * /subscriptions/plans:
 *   get:
 *     summary: The plan catalog (limits and informational pricing)
 *     tags: [Subscription & Billing]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Plan catalog fetched successfully }
 */
router.get('/plans', protect, subscriptionController.getPlans);

/**
 * @swagger
 * /subscriptions/me:
 *   get:
 *     summary: The caller's company's subscription and current usage against plan limits
 *     tags: [Subscription & Billing]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: company
 *         schema: { type: string }
 *         description: super_admin only
 *     responses:
 *       200: { description: Subscription fetched successfully }
 */
router.get('/me', protect, requirePermission('subscription:read'), validate(subscriptionValidator.withCompany), subscriptionController.getMe);

/**
 * @swagger
 * /subscriptions/me/plan:
 *   patch:
 *     summary: Change the company's plan
 *     tags: [Subscription & Billing]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [plan]
 *             properties:
 *               plan: { type: string, enum: [free, starter, professional, enterprise] }
 *     responses:
 *       200: { description: Plan changed successfully }
 */
router.patch(
  '/me/plan',
  protect,
  requirePermission('subscription:manage'),
  validate(subscriptionValidator.changePlan),
  subscriptionController.changePlan
);

/**
 * @swagger
 * /subscriptions/me/cancel:
 *   post:
 *     summary: Cancel the company's subscription
 *     tags: [Subscription & Billing]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Subscription canceled successfully }
 */
router.post(
  '/me/cancel',
  protect,
  requirePermission('subscription:manage'),
  validate(subscriptionValidator.cancel),
  subscriptionController.cancel
);

/**
 * @swagger
 * /subscriptions/me/billing-history:
 *   get:
 *     summary: List the company's billing history
 *     tags: [Subscription & Billing]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Billing history fetched successfully }
 *   post:
 *     summary: Record a billing history entry (informational — no real payment processing)
 *     tags: [Subscription & Billing]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [plan, amount]
 *             properties:
 *               plan: { type: string }
 *               amount: { type: number }
 *               currency: { type: string, example: USD }
 *               description: { type: string }
 *     responses:
 *       201: { description: Billing history entry recorded successfully }
 */
router
  .route('/me/billing-history')
  .get(
    protect,
    requirePermission('subscription:read'),
    validate(subscriptionValidator.listBillingHistory),
    subscriptionController.listBillingHistory
  )
  .post(
    protect,
    requirePermission('subscription:manage'),
    validate(subscriptionValidator.recordBillingHistory),
    subscriptionController.recordBillingHistory
  );

module.exports = router;
