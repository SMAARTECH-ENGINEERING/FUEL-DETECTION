const billingHistoryRepository = require('../repositories/billingHistory.repository');
const ApiError = require('../utils/ApiError');
const { ROLES } = require('../constants/roles');

const resolveCompanyId = (source, requester) => {
  if (requester.role === ROLES.SUPER_ADMIN) {
    if (!source.company) throw ApiError.badRequest('company is required when accessing billing history as super_admin');
    return source.company;
  }
  if (!requester.company) throw ApiError.badRequest('You must create your company before accessing billing history');
  return requester.company;
};

const list = (queryString, requester) => {
  const companyId = resolveCompanyId(queryString, requester);
  return billingHistoryRepository.list(queryString, { company: companyId });
};

const record = async (payload, requester) => {
  const companyId = resolveCompanyId(payload, requester);
  return billingHistoryRepository.create({
    company: companyId,
    plan: payload.plan,
    amount: payload.amount,
    currency: payload.currency,
    description: payload.description,
    billedAt: payload.billedAt,
    recordedBy: requester.id,
  });
};

module.exports = { list, record };
