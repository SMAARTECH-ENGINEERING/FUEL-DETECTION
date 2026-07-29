import axiosInstance from './axiosInstance';

const unwrapUser = (promise) => promise.then((envelope) => envelope.data.user);

// Paginated list — caller needs both `data` and `meta`, so this one is
// intentionally left as the raw envelope (see companyApi.js for the same
// convention).
export function listUsers(params) {
  return axiosInstance.get('/users', { params });
}

export function inviteUser(payload) {
  return unwrapUser(axiosInstance.post('/users', payload));
}

export function getUserById(id) {
  return unwrapUser(axiosInstance.get(`/users/${id}`));
}

export function updateUser(id, payload) {
  return unwrapUser(axiosInstance.patch(`/users/${id}`, payload));
}

export function deactivateUser(id) {
  return unwrapUser(axiosInstance.delete(`/users/${id}`));
}

export function reactivateUser(id) {
  return unwrapUser(axiosInstance.patch(`/users/${id}/reactivate`));
}
