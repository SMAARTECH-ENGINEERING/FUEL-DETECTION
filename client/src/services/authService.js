import axiosClient from '@/api/axiosClient';
import { ENDPOINTS } from '@/constants/apiEndpoints';

const login = (payload) => axiosClient.post(`${ENDPOINTS.AUTH}/login`, payload);

const register = (payload) => axiosClient.post(`${ENDPOINTS.AUTH}/register`, payload);

const refreshToken = () => axiosClient.post(`${ENDPOINTS.AUTH}/refresh-token`);

const logout = () => axiosClient.post(`${ENDPOINTS.AUTH}/logout`);

const logoutAll = () => axiosClient.post(`${ENDPOINTS.AUTH}/logout-all`);

const getMe = () => axiosClient.get(`${ENDPOINTS.AUTH}/me`);

const changePassword = (payload) => axiosClient.patch(`${ENDPOINTS.AUTH}/change-password`, payload);

const forgotPassword = (payload) => axiosClient.post(`${ENDPOINTS.AUTH}/forgot-password`, payload);

const resetPassword = (token, payload) =>
  axiosClient.patch(`${ENDPOINTS.AUTH}/reset-password/${token}`, payload);

const getMyPermissions = () => axiosClient.get(`${ENDPOINTS.ROLES}/me/permissions`);

export default {
  login,
  register,
  refreshToken,
  logout,
  logoutAll,
  getMe,
  changePassword,
  forgotPassword,
  resetPassword,
  getMyPermissions,
};
