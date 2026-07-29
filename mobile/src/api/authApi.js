import axiosInstance from './axiosInstance';

// Convention for this API layer: unwrap the envelope's `data` here so
// callers get the payload directly (e.g. `{ user, accessToken }`).
const unwrap = (promise) => promise.then((envelope) => envelope.data);

export function login({ email, password }) {
  return unwrap(axiosInstance.post('/auth/login', { email, password }));
}

export function logout() {
  return axiosInstance.post('/auth/logout');
}

export function refreshAccessToken() {
  return unwrap(axiosInstance.post('/auth/refresh-token'));
}

export function fetchCurrentUser() {
  return unwrap(axiosInstance.get('/auth/me'));
}

export function forgotPassword({ email }) {
  return axiosInstance.post('/auth/forgot-password', { email });
}

export function resetPassword({ token, password }) {
  return axiosInstance.patch(`/auth/reset-password/${token}`, { password });
}

// Revokes the refresh cookie server-side on success — the caller must log
// the user out locally afterward (see ChangePasswordScreen).
export function changePassword({ currentPassword, newPassword }) {
  return axiosInstance.patch('/auth/change-password', { currentPassword, newPassword });
}
