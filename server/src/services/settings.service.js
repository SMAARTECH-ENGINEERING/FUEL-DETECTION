const settingsRepository = require('../repositories/settings.repository');
const ApiError = require('../utils/ApiError');
const { ROLES } = require('../constants/roles');
const { DEFAULT_SETTINGS } = require('../constants/settings');

const resolveCompanyId = (source, requester) => {
  if (requester.role === ROLES.SUPER_ADMIN) {
    if (!source.company) throw ApiError.badRequest('company is required when accessing settings as super_admin');
    return source.company;
  }
  if (!requester.company) throw ApiError.badRequest('You must create your company before accessing settings');
  return requester.company;
};

const get = async (query, requester) => {
  const companyId = resolveCompanyId(query, requester);
  const settings = await settingsRepository.findByCompany(companyId);
  return settings || { company: companyId, ...DEFAULT_SETTINGS };
};

const update = async (payload, requester) => {
  const companyId = resolveCompanyId(payload, requester);
  const { company, ...fields } = payload;
  return settingsRepository.upsert(companyId, { ...fields, updatedBy: requester.id });
};

/**
 * Shared by any module that needs a company's effective (saved or default)
 * detection thresholds / timezone — Modules 11, 12, and 19 call this
 * instead of reading fixed constants directly. Returns a plain object
 * (not a Mongoose document) so callers never need to know whether the
 * company has customized anything yet.
 */
const getEffectiveSettings = async (companyId) => {
  const settings = await settingsRepository.findByCompany(companyId);
  return settings ? settings.toObject() : { ...DEFAULT_SETTINGS };
};

module.exports = { get, update, getEffectiveSettings };
