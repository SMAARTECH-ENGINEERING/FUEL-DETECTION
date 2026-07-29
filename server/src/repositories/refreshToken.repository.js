const RefreshToken = require('../models/refreshToken.model');

const create = (data) => RefreshToken.create(data);

const findByTokenHash = (tokenHash) => RefreshToken.findOne({ tokenHash });

const revokeById = (id, replacedByToken = null) =>
  RefreshToken.findByIdAndUpdate(id, { revokedAt: new Date(), replacedByToken }, { new: true });

const revokeAllForUser = (userId) =>
  RefreshToken.updateMany({ user: userId, revokedAt: null }, { revokedAt: new Date() });

module.exports = {
  create,
  findByTokenHash,
  revokeById,
  revokeAllForUser,
};
