import axiosInstance from './axiosInstance';

const unwrapGeofence = (promise) => promise.then((envelope) => envelope.data.geofence);

// Paginated list. Note: unlike every other list endpoint, this one has no
// `company` query param at all (not even for super_admin) — the response
// does at least include `company` per record, so callers filter client-side
// (see TrackingScreen's usage in Module 9).
export function listGeofences(params) {
  return axiosInstance.get('/geofences', { params });
}

export function createGeofence(payload) {
  return unwrapGeofence(axiosInstance.post('/geofences', payload));
}

export function getGeofenceById(id) {
  return unwrapGeofence(axiosInstance.get(`/geofences/${id}`));
}

export function updateGeofence(id, payload) {
  return unwrapGeofence(axiosInstance.patch(`/geofences/${id}`, payload));
}

export function deactivateGeofence(id) {
  return unwrapGeofence(axiosInstance.delete(`/geofences/${id}`));
}

export function reactivateGeofence(id) {
  return unwrapGeofence(axiosInstance.patch(`/geofences/${id}/reactivate`));
}

// Paginated list (populates `vehicle` with registration/make/model, unlike
// the geofence itself).
export function listGeofenceEvents(id, params) {
  return axiosInstance.get(`/geofences/${id}/events`, { params });
}
