const AuditLog = require('../models/auditLog.model');
const { paginateQuery } = require('../utils/apiFeatures');

// Only used by list() - `company` is deliberately left unpopulated (an
// existing test asserts `entry.company` equals the raw company id string
// on this exact endpoint), and findById/create have no reason to populate
// since nothing compares `user`/`company` as objects there either.
const USER_POPULATE = { path: 'user', select: 'name email role' };

const create = (data) => AuditLog.create(data);

const findById = (id) => AuditLog.findById(id);

const list = (queryString, baseFilter = {}) =>
  paginateQuery(AuditLog, {
    baseFilter,
    queryString,
    searchableFields: [],
    sortDefault: '-createdAt',
    populate: USER_POPULATE,
  });

module.exports = { create, findById, list };
