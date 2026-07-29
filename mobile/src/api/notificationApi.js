import axiosInstance from './axiosInstance';

const unwrap = (promise) => promise.then((envelope) => envelope.data);

// Always self-scoped (the caller's own notifications) — no company/vehicle
// params, no super_admin edge case, unlike almost every other list endpoint.
export function listNotifications(params) {
  return axiosInstance.get('/notifications', { params });
}

export function getUnreadCount() {
  return unwrap(axiosInstance.get('/notifications/unread-count')).then((data) => data.unreadCount);
}

export function markAsRead(id) {
  return unwrap(axiosInstance.patch(`/notifications/${id}/read`)).then((data) => data.notification);
}

export function markAllAsRead() {
  return unwrap(axiosInstance.patch('/notifications/mark-all-read'));
}
