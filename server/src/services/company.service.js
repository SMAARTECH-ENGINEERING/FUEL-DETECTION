const companyRepository = require('../repositories/company.repository');
const userRepository = require('../repositories/user.repository');
const subscriptionService = require('./subscription.service');
const ApiError = require('../utils/ApiError');
const { ROLES } = require('../constants/roles');

const assertOwnership = (company, requester) => {
  if (requester.role === ROLES.SUPER_ADMIN) return;
  if (!requester.company || requester.company.toString() !== company._id.toString()) {
    throw ApiError.forbidden('You do not have access to this company');
  }
};

const create = async (payload, requester) => {
  if (requester.company) {
    throw ApiError.conflict('You have already created a company for this account');
  }

  const company = await companyRepository.create({ ...payload, createdBy: requester.id });
  const user = await userRepository.updateById(requester.id, { company: company._id });
  // Module 23: a trial's start date must be anchored to actual signup, not
  // to whenever someone first queries subscription state — so this is a
  // real auto-create here, not a lazy default like Module 21's Settings.
  await subscriptionService.createTrialSubscription(company._id);

  return { company, user };
};

const list = (queryString) => companyRepository.list(queryString);

const getById = async (id, requester) => {
  const company = await companyRepository.findById(id);
  if (!company) throw ApiError.notFound('Company not found');
  assertOwnership(company, requester);
  return company;
};

const update = async (id, payload, requester) => {
  const company = await companyRepository.findById(id);
  if (!company) throw ApiError.notFound('Company not found');
  assertOwnership(company, requester);

  const updatePayload = { ...payload };
  if (requester.role !== ROLES.SUPER_ADMIN) {
    delete updatePayload.isActive;
    delete updatePayload.subscriptionPlan;
  }

  return companyRepository.updateById(id, updatePayload);
};

const deactivate = async (id) => {
  const company = await companyRepository.findById(id);
  if (!company) throw ApiError.notFound('Company not found');
  if (!company.isActive) throw ApiError.badRequest('Company is already deactivated');
  return companyRepository.updateById(id, { isActive: false });
};

const reactivate = async (id) => {
  const company = await companyRepository.findById(id);
  if (!company) throw ApiError.notFound('Company not found');
  if (company.isActive) throw ApiError.badRequest('Company is already active');
  return companyRepository.updateById(id, { isActive: true });
};

module.exports = { create, list, getById, update, deactivate, reactivate };
