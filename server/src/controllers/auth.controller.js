const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');
const authService = require('../services/auth.service');
const { setRefreshTokenCookie, clearRefreshTokenCookie } = require('../helpers/cookie.helper');
const { REFRESH_TOKEN_COOKIE_NAME } = require('../constants/auth');

const requestMeta = (req) => ({ userAgent: req.headers['user-agent'], ip: req.ip });

const register = catchAsync(async (req, res) => {
  const { user, accessToken, refreshToken, refreshTokenExpiresAt } = await authService.register(
    req.body,
    requestMeta(req)
  );
  setRefreshTokenCookie(res, refreshToken, refreshTokenExpiresAt);
  return ApiResponse.created(res, {
    message: 'Account created successfully',
    data: { user, accessToken },
  });
});

const login = catchAsync(async (req, res) => {
  const { user, accessToken, refreshToken, refreshTokenExpiresAt } = await authService.login(
    req.body,
    requestMeta(req)
  );
  setRefreshTokenCookie(res, refreshToken, refreshTokenExpiresAt);
  return ApiResponse.success(res, {
    message: 'Logged in successfully',
    data: { user, accessToken },
  });
});

const refreshToken = catchAsync(async (req, res) => {
  const rawToken = req.cookies?.[REFRESH_TOKEN_COOKIE_NAME] || req.body.refreshToken;
  const { accessToken, refreshToken: newRefreshToken, refreshTokenExpiresAt } = await authService.refresh(
    rawToken,
    requestMeta(req)
  );
  setRefreshTokenCookie(res, newRefreshToken, refreshTokenExpiresAt);
  return ApiResponse.success(res, {
    message: 'Access token refreshed',
    data: { accessToken },
  });
});

const logout = catchAsync(async (req, res) => {
  const rawToken = req.cookies?.[REFRESH_TOKEN_COOKIE_NAME] || req.body.refreshToken;
  await authService.logout(rawToken);
  clearRefreshTokenCookie(res);
  return ApiResponse.success(res, { message: 'Logged out successfully' });
});

const logoutAll = catchAsync(async (req, res) => {
  await authService.logoutAll(req.user.id);
  clearRefreshTokenCookie(res);
  return ApiResponse.success(res, { message: 'Logged out from all devices' });
});

const me = catchAsync(async (req, res) => {
  return ApiResponse.success(res, { message: 'Current user fetched', data: { user: req.user } });
});

const changePassword = catchAsync(async (req, res) => {
  await authService.changePassword(req.user.id, req.body);
  clearRefreshTokenCookie(res);
  return ApiResponse.success(res, { message: 'Password changed. Please log in again.' });
});

const forgotPassword = catchAsync(async (req, res) => {
  await authService.forgotPassword(req.body.email);
  return ApiResponse.success(res, {
    message: 'If an account with that email exists, a password reset link has been sent.',
  });
});

const resetPassword = catchAsync(async (req, res) => {
  await authService.resetPassword(req.params.token, req.body.password);
  return ApiResponse.success(res, { message: 'Password reset successfully. Please log in again.' });
});

module.exports = {
  register,
  login,
  refreshToken,
  logout,
  logoutAll,
  me,
  changePassword,
  forgotPassword,
  resetPassword,
};
