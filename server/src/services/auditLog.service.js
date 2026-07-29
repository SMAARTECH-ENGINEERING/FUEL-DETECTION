const auditLogRepository = require('../repositories/auditLog.repository');
const ApiError = require('../utils/ApiError');
const logger = require('../config/logger');
const { ROLES } = require('../constants/roles');

/**
 * Fire-and-forget by design from every caller (the global middleware and
 * auth.service.js's explicit hooks both call this without awaiting) — a
 * missed audit entry must never block or fail the real request it
 * describes. Errors are logged, never thrown or propagated.
 */
const record = async (entry) => {
  try {
    await auditLogRepository.create(entry);
  } catch (err) {
    logger.error(`Audit log write failed: ${err.message}`);
  }
};

const list = (queryString, requester) => {
  const baseFilter = requester.role === ROLES.SUPER_ADMIN ? {} : { company: requester.company };
  return auditLogRepository.list(queryString, baseFilter);
};

const getById = async (id, requester) => {
  const entry = await auditLogRepository.findById(id);
  if (!entry) throw ApiError.notFound('Audit log entry not found');

  if (requester.role !== ROLES.SUPER_ADMIN) {
    if (!entry.company || entry.company.toString() !== requester.company.toString()) {
      throw ApiError.forbidden('You do not have access to this audit log entry');
    }
  }
  return entry;
};

module.exports = { record, list, getById };
