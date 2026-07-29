const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const refreshTokenRepository = require('../repositories/refreshToken.repository');

const hashToken = (rawToken) => crypto.createHash('sha256').update(rawToken).digest('hex');

const generateAccessToken = (user) =>
  jwt.sign({ sub: user._id.toString(), role: user.role }, env.jwt.accessSecret, {
    expiresIn: env.jwt.accessExpiresIn,
  });

const issueRefreshToken = async (userId, meta = {}) => {
  const rawToken = crypto.randomBytes(40).toString('hex');
  const expiresAt = new Date(Date.now() + env.jwt.refreshExpiresInMs);

  await refreshTokenRepository.create({
    user: userId,
    tokenHash: hashToken(rawToken),
    userAgent: meta.userAgent || null,
    ip: meta.ip || null,
    expiresAt,
  });

  return { rawToken, expiresAt };
};

/**
 * Verifies and rotates a refresh token. Detects reuse of an already-revoked
 * token (a strong signal of theft) by revoking every session for that user.
 */
const rotateRefreshToken = async (rawToken, meta = {}) => {
  const tokenHash = hashToken(rawToken);
  const existing = await refreshTokenRepository.findByTokenHash(tokenHash);

  if (!existing) {
    throw ApiError.unauthorized('Invalid refresh token');
  }

  if (existing.revokedAt) {
    await refreshTokenRepository.revokeAllForUser(existing.user);
    throw ApiError.unauthorized('Refresh token reuse detected. All sessions have been revoked.');
  }

  if (existing.expiresAt <= new Date()) {
    throw ApiError.unauthorized('Refresh token has expired');
  }

  const { rawToken: newRawToken, expiresAt } = await issueRefreshToken(existing.user, meta);
  const newRecord = await refreshTokenRepository.findByTokenHash(hashToken(newRawToken));
  await refreshTokenRepository.revokeById(existing._id, newRecord._id);

  return { userId: existing.user, rawToken: newRawToken, expiresAt };
};

const revokeRefreshToken = async (rawToken) => {
  const existing = await refreshTokenRepository.findByTokenHash(hashToken(rawToken));
  if (existing && !existing.revokedAt) {
    await refreshTokenRepository.revokeById(existing._id);
  }
};

const revokeAllUserTokens = (userId) => refreshTokenRepository.revokeAllForUser(userId);

module.exports = {
  hashToken,
  generateAccessToken,
  issueRefreshToken,
  rotateRefreshToken,
  revokeRefreshToken,
  revokeAllUserTokens,
};
