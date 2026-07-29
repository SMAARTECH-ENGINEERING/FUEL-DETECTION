import axiosInstance from './axiosInstance';

const unwrap = (promise) => promise.then((envelope) => envelope.data);

// Paginated list — caller needs both `data` and `meta`.
export function listAlerts(params) {
  return axiosInstance.get('/alerts', { params });
}

// Populates `sourceId` with the full underlying record (TheftAlert /
// GeofenceEvent / MaintenanceSchedule, per `sourceModel`) — list does not.
export function getAlertById(id) {
  return unwrap(axiosInstance.get(`/alerts/${id}`)).then((data) => data.alert);
}

export function markAsRead(id) {
  return unwrap(axiosInstance.patch(`/alerts/${id}/read`)).then((data) => data.alert);
}

export function markAsUnread(id) {
  return unwrap(axiosInstance.patch(`/alerts/${id}/unread`)).then((data) => data.alert);
}

export function dismissAlert(id) {
  return unwrap(axiosInstance.patch(`/alerts/${id}/dismiss`)).then((data) => data.alert);
}

export function markAllAsRead() {
  return unwrap(axiosInstance.patch('/alerts/mark-all-read'));
}
