const User = require('../models/user.model');
const { paginateQuery } = require('../utils/apiFeatures');

const create = (data) => User.create(data);

const findById = (id, { withSensitive = false } = {}) => {
  const query = User.findById(id);
  if (withSensitive) query.select('+password +passwordChangedAt');
  return query;
};

const findByEmail = (email, { withPassword = false } = {}) => {
  const query = User.findOne({ email: email.toLowerCase() });
  if (withPassword) query.select('+password +passwordChangedAt');
  return query;
};

const findByResetToken = (tokenHash) =>
  User.findOne({
    passwordResetToken: tokenHash,
    passwordResetExpires: { $gt: new Date() },
  }).select('+passwordResetToken +passwordResetExpires');

const existsByEmail = (email) => User.exists({ email: email.toLowerCase() });

const updateById = (id, update) => User.findByIdAndUpdate(id, update, { new: true, runValidators: true });

const list = (queryString, baseFilter = {}) =>
  paginateQuery(User, {
    baseFilter,
    queryString,
    searchableFields: ['name', 'email'],
    sortDefault: '-createdAt',
  });

const findActiveByCompanyAndRoles = (companyId, roles) =>
  User.find({ company: companyId, role: { $in: roles }, isActive: true });

module.exports = {
  create,
  findById,
  findByEmail,
  findByResetToken,
  existsByEmail,
  updateById,
  list,
  findActiveByCompanyAndRoles,
};
