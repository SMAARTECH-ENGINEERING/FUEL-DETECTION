const env = require('../config/env');
const { REFRESH_TOKEN_COOKIE_NAME, REFRESH_TOKEN_COOKIE_PATH } = require('../constants/auth');

const cookieOptions = (expiresAt) => ({
  httpOnly: true,
  secure: env.isProd,
  sameSite: env.isProd ? 'strict' : 'lax',
  path: REFRESH_TOKEN_COOKIE_PATH,
  expires: expiresAt,
});

const setRefreshTokenCookie = (res, token, expiresAt) => {
  res.cookie(REFRESH_TOKEN_COOKIE_NAME, token, cookieOptions(expiresAt));
};

const clearRefreshTokenCookie = (res) => {
  res.clearCookie(REFRESH_TOKEN_COOKIE_NAME, { path: REFRESH_TOKEN_COOKIE_PATH });
};

module.exports = { setRefreshTokenCookie, clearRefreshTokenCookie };
