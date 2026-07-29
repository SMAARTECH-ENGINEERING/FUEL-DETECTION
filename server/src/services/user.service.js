const crypto = require('crypto');
const userRepository = require('../repositories/user.repository');
const companyRepository = require('../repositories/company.repository');
const tokenService = require('./token.service');
const subscriptionService = require('./subscription.service');
const sendEmail = require('../utils/sendEmail');
const ApiError = require('../utils/ApiError');
const logger = require('../config/logger');
const env = require('../config/env');
const { ROLES } = require('../constants/roles');
const { hasPermission } = require('../constants/rolePermissions');
const { INVITE_TOKEN_TTL_HOURS } = require('../constants/auth');

const ADMIN_ROLES = [ROLES.COMPANY_ADMIN, ROLES.SUPER_ADMIN];
const SELF_EDITABLE_FIELDS = ['name', 'phone'];
const ADMIN_EDITABLE_FIELDS = ['name', 'phone', 'role', 'isActive'];

const resolveCompanyId = (payload, requester) => {
  if (requester.role === ROLES.SUPER_ADMIN) {
    if (!payload.company) {
      throw ApiError.badRequest('company is required when creating a user as super_admin');
    }
    return payload.company;
  }
  if (!requester.company) {
    throw ApiError.badRequest('You must create your company before adding team members');
  }
  return requester.company;
};

const assertManageable = (target, requester) => {
  if (!hasPermission(requester.role, 'user:manage')) {
    throw ApiError.forbidden('You do not have permission to manage this user');
  }
  if (requester.role === ROLES.SUPER_ADMIN) return;

  if (!target.company || target.company.toString() !== requester.company.toString()) {
    throw ApiError.forbidden('You do not have access to this user');
  }
  if (ADMIN_ROLES.includes(target.role)) {
    throw ApiError.forbidden('You cannot manage an admin account');
  }
};

const create = async (payload, requester) => {
  const companyId = resolveCompanyId(payload, requester);
  await subscriptionService.assertCanCreateResource(companyId, 'user');

  const alreadyExists = await userRepository.existsByEmail(payload.email);
  if (alreadyExists) {
    throw ApiError.conflict('An account with this email already exists');
  }

  const temporaryPassword = crypto.randomBytes(24).toString('hex');
  const user = await userRepository.create({
    name: payload.name,
    email: payload.email,
    phone: payload.phone,
    role: payload.role,
    company: companyId,
    password: temporaryPassword,
  });

  const rawInviteToken = crypto.randomBytes(32).toString('hex');
  user.passwordResetToken = tokenService.hashToken(rawInviteToken);
  user.passwordResetExpires = new Date(Date.now() + INVITE_TOKEN_TTL_HOURS * 60 * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  const company = await companyRepository.findById(companyId);
  const inviteUrl = `${env.clientUrl}/reset-password/${rawInviteToken}`;

  try {
    await sendEmail({
      to: user.email,
      subject: `You've been invited to join ${company ? company.name : 'the platform'}`,
      html: `<p>Hello ${user.name},</p><p>You have been added as a <strong>${user.role}</strong>${
        company ? ` at ${company.name}` : ''
      }.</p><p>Set your password to get started (this link expires in ${INVITE_TOKEN_TTL_HOURS} hours):</p><p><a href="${inviteUrl}">${inviteUrl}</a></p>`,
    });
  } catch (err) {
    logger.error(`Failed to send invite email to ${user.email}: ${err.message}`);
  }

  return user;
};

const list = (queryString, requester) => {
  let baseFilter;
  if (requester.role === ROLES.SUPER_ADMIN) {
    baseFilter = {};
  } else if (!requester.company) {
    // No company yet means there's no real tenant to scope by - `{ company:
    // null }` would instead match *every* other account across every
    // company that also hasn't set one up yet, leaking their name/email to
    // each other. The only safe result set here is the requester themself.
    baseFilter = { _id: requester.id };
  } else {
    baseFilter = { company: requester.company };
  }
  return userRepository.list(queryString, baseFilter);
};

const getById = async (id, requester) => {
  const user = await userRepository.findById(id);
  if (!user) throw ApiError.notFound('User not found');

  if (requester.id === id) return user;

  if (!hasPermission(requester.role, 'user:read')) {
    throw ApiError.forbidden('You do not have permission to view this user');
  }
  if (requester.role !== ROLES.SUPER_ADMIN) {
    if (!user.company || user.company.toString() !== requester.company.toString()) {
      throw ApiError.forbidden('You do not have access to this user');
    }
  }
  return user;
};

const update = async (id, payload, requester) => {
  const user = await userRepository.findById(id);
  if (!user) throw ApiError.notFound('User not found');

  const isSelf = requester.id === id;
  let allowedFields;

  if (isSelf) {
    allowedFields = SELF_EDITABLE_FIELDS;
  } else {
    assertManageable(user, requester);
    allowedFields = ADMIN_EDITABLE_FIELDS;
  }

  const updatePayload = {};
  allowedFields.forEach((field) => {
    if (payload[field] !== undefined) updatePayload[field] = payload[field];
  });

  if (Object.keys(updatePayload).length === 0) {
    throw ApiError.badRequest('No valid fields to update');
  }

  const updated = await userRepository.updateById(id, updatePayload);

  if (updatePayload.isActive === false) {
    await tokenService.revokeAllUserTokens(user._id);
  }

  return updated;
};

const deactivate = async (id, requester) => {
  if (id === requester.id) {
    throw ApiError.badRequest('You cannot deactivate your own account');
  }

  const user = await userRepository.findById(id);
  if (!user) throw ApiError.notFound('User not found');
  assertManageable(user, requester);

  if (!user.isActive) throw ApiError.badRequest('User is already deactivated');

  await tokenService.revokeAllUserTokens(user._id);
  return userRepository.updateById(id, { isActive: false });
};

const reactivate = async (id, requester) => {
  const user = await userRepository.findById(id);
  if (!user) throw ApiError.notFound('User not found');
  assertManageable(user, requester);

  if (user.isActive) throw ApiError.badRequest('User is already active');
  return userRepository.updateById(id, { isActive: true });
};

module.exports = { create, list, getById, update, deactivate, reactivate };
