import axiosInstance from './axiosInstance';

// listTheftAlerts started as read-only in Module 10 (Fuel Monitoring, shown
// inline on a vehicle's fuel screen) — Module 12 (Alerts) adds the actual
// acknowledge/resolve/false-positive workflow here rather than duplicating
// the list function.
export function listTheftAlerts(params) {
  return axiosInstance.get('/theft-alerts', { params });
}

export function getTheftAlertById(id) {
  return axiosInstance.get(`/theft-alerts/${id}`).then((envelope) => envelope.data.alert);
}

// status: 'acknowledged' | 'resolved' | 'false_positive'. The backend
// enforces its own state machine (open -> acknowledged|resolved|false_positive,
// acknowledged -> resolved|false_positive, both terminal) — mirror it
// client-side (see AlertDetailScreen's ALLOWED_TRANSITIONS) to avoid
// offering a doomed action rather than relying on the 400 alone.
export function updateTheftAlertStatus(id, { status, resolutionNotes }) {
  return axiosInstance
    .patch(`/theft-alerts/${id}/status`, { status, resolutionNotes })
    .then((envelope) => envelope.data.alert);
}
