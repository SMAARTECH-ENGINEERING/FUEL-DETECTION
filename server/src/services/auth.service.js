const crypto = require('crypto');
const userRepository = require('../repositories/user.repository');
const tokenService = require('./token.service');
const auditLogService = require('./auditLog.service');
const sendEmail = require('../utils/sendEmail');
const ApiError = require('../utils/ApiError');
const logger = require('../config/logger');
const env = require('../config/env');
const { ROLES } = require('../constants/roles');
const { PASSWORD_RESET_TOKEN_TTL_MINUTES } = require('../constants/auth');
const { AUDIT_ACTIONS } = require('../constants/auditLog');

/**
 * Explicit audit hooks for the handful of auth events the generic
 * middleware (middleware/auditLogger.js) can't handle well — /auth is
 * excluded there because these need either a status/reason the middleware
 * doesn't have yet (login failure) or fire before req.user exists at all
 * (register, login). Fire-and-forget, same reliability tier as every other
 * audit write — never awaited, never allowed to affect the real response.
 */
const auditAuthEvent = (fields) => auditLogService.record({ resource: 'auth', requestBody: null, ...fields });

const issueSession = async (user, meta) => {
  const accessToken = tokenService.generateAccessToken(user);
  const { rawToken: refreshToken, expiresAt } = await tokenService.issueRefreshToken(user._id, meta);
  return { accessToken, refreshToken, refreshTokenExpiresAt: expiresAt };
};

const register = async ({ name, email, password, phone }, meta) => {
  const alreadyExists = await userRepository.existsByEmail(email);
  if (alreadyExists) {
    throw ApiError.conflict('An account with this email already exists');
  }

  const user = await userRepository.create({
    name,
    email,
    password,
    phone,
    role: ROLES.COMPANY_ADMIN,
  });

  logger.info(`New account registered: ${user.email} (${user.role})`);
  auditAuthEvent({
    company: null,
    user: user._id,
    action: AUDIT_ACTIONS.REGISTER,
    resourceId: user._id.toString(),
    method: 'POST',
    path: '/auth/register',
    statusCode: 201,
    ipAddress: meta?.ip || null,
    userAgent: meta?.userAgent || null,
  });
  const session = await issueSession(user, meta);
  return { user, ...session };
};

const login = async ({ email, password }, meta) => {
  const user = await userRepository.findByEmail(email, { withPassword: true });

  if (!user || !(await user.comparePassword(password))) {
    logger.warn(`Failed login attempt for email: ${email}`);
    auditAuthEvent({
      company: null,
      user: null,
      action: AUDIT_ACTIONS.LOGIN_FAILED,
      resourceId: null,
      method: 'POST',
      path: '/auth/login',
      statusCode: 401,
      metadata: { attemptedEmail: email },
      ipAddress: meta?.ip || null,
      userAgent: meta?.userAgent || null,
    });
    throw ApiError.unauthorized('Invalid email or password');
  }

  if (!user.isActive) {
    throw ApiError.forbidden('This account has been deactivated');
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  auditAuthEvent({
    company: user.company || null,
    user: user._id,
    action: AUDIT_ACTIONS.LOGIN,
    resourceId: null,
    method: 'POST',
    path: '/auth/login',
    statusCode: 200,
    ipAddress: meta?.ip || null,
    userAgent: meta?.userAgent || null,
  });

  const session = await issueSession(user, meta);
  return { user, ...session };
};

const refresh = async (rawToken, meta) => {
  if (!rawToken) throw ApiError.unauthorized('Refresh token is missing');

  const { userId, rawToken: newRefreshToken, expiresAt } = await tokenService.rotateRefreshToken(
    rawToken,
    meta
  );

  const user = await userRepository.findById(userId);
  if (!user || !user.isActive) {
    throw ApiError.unauthorized('Account no longer available');
  }

  const accessToken = tokenService.generateAccessToken(user);
  return { user, accessToken, refreshToken: newRefreshToken, refreshTokenExpiresAt: expiresAt };
};

const logout = async (rawToken) => {
  if (rawToken) await tokenService.revokeRefreshToken(rawToken);
};

const logoutAll = async (userId) => {
  await tokenService.revokeAllUserTokens(userId);
  auditAuthEvent({
    company: null,
    user: userId,
    action: AUDIT_ACTIONS.LOGOUT,
    resourceId: null,
    method: 'POST',
    path: '/auth/logout-all',
    statusCode: 200,
  });
};

const changePassword = async (userId, { currentPassword, newPassword }) => {
  const user = await userRepository.findById(userId, { withSensitive: true });

  if (!user || !(await user.comparePassword(currentPassword))) {
    throw ApiError.badRequest('Current password is incorrect');
  }

  user.password = newPassword;
  user.passwordChangedAt = new Date(Date.now() - 1000);
  await user.save();

  await tokenService.revokeAllUserTokens(user._id);
  auditAuthEvent({
    company: user.company || null,
    user: user._id,
    action: AUDIT_ACTIONS.UPDATE,
    resourceId: user._id.toString(),
    method: 'PATCH',
    path: '/auth/change-password',
    statusCode: 200,
  });
};

const forgotPassword = async (email) => {
  const user = await userRepository.findByEmail(email);
  if (!user) {
    logger.info(`Password reset requested for unknown email: ${email}`);
    return;
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  user.passwordResetToken = tokenService.hashToken(rawToken);
  user.passwordResetExpires = new Date(Date.now() + PASSWORD_RESET_TOKEN_TTL_MINUTES * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  const resetUrl = `${env.clientUrl}/reset-password/${rawToken}`;

  try {
    await sendEmail({
      to: user.email,
      subject: 'Password reset request',
      html: `<p>You requested a password reset.</p><p>This link expires in ${PASSWORD_RESET_TOKEN_TTL_MINUTES} minutes:</p><p><a href="${resetUrl}">${resetUrl}</a></p><p>If you did not request this, ignore this email.</p>`,
    });
  } catch (err) {
    user.passwordResetToken = null;
    user.passwordResetExpires = null;
    await user.save({ validateBeforeSave: false });
    logger.error(`Failed to send password reset email: ${err.message}`);
    throw ApiError.internal('Failed to send password reset email. Please try again later.');
  }
};

const resetPassword = async (rawToken, newPassword) => {
  const tokenHash = tokenService.hashToken(rawToken);
  const user = await userRepository.findByResetToken(tokenHash);

  if (!user) {
    throw ApiError.badRequest('Password reset token is invalid or has expired');
  }

  user.password = newPassword;
  user.passwordChangedAt = new Date(Date.now() - 1000);
  user.passwordResetToken = null;
  user.passwordResetExpires = null;
  await user.save();

  await tokenService.revokeAllUserTokens(user._id);
  auditAuthEvent({
    company: user.company || null,
    user: user._id,
    action: AUDIT_ACTIONS.UPDATE,
    resourceId: user._id.toString(),
    method: 'POST',
    path: '/auth/reset-password',
    statusCode: 200,
  });
};

module.exports = {
  register,
  login,
  refresh,
  logout,
  logoutAll,
  changePassword,
  forgotPassword,
  resetPassword,
};
