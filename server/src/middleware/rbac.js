const ApiError = require('../utils/ApiError');
const { ROLES } = require('../constants/roles');
const { hasPermission } = require('../constants/rolePermissions');

/**
 * Coarse role gate. Use when access depends only on "which role is this",
 * not on a specific resource/action (e.g. admin-only settings screens).
 */
const restrictTo = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(ApiError.forbidden('You do not have permission to perform this action.'));
  }
  return next();
};

/**
 * Fine-grained permission gate, e.g. requirePermission('vehicle:manage').
 * Must run after `protect` so req.user is populated.
 */
const requirePermission = (permission) => (req, res, next) => {
  if (!req.user || !hasPermission(req.user.role, permission)) {
    return next(ApiError.forbidden('You do not have permission to perform this action.'));
  }
  return next();
};

/**
 * Attaches req.scope.companyId for downstream queries to filter on.
 * null for super_admin (unrestricted), otherwise the caller's own company.
 * Must run after `protect`.
 */
const attachCompanyScope = (req, res, next) => {
  req.scope = {
    companyId: req.user.role === ROLES.SUPER_ADMIN ? null : req.user.company,
  };
  next();
};

module.exports = { restrictTo, requirePermission, attachCompanyScope };
