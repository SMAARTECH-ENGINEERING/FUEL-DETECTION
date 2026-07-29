import axiosInstance from './axiosInstance';

// Company-level detection thresholds — distinct from settingsSlice.js's
// client-only app preferences (theme/units/notifications). Only
// company_admin/super_admin have setting:read at all; fleet_manager/
// driver/viewer have no permission for this resource whatsoever.
const unwrap = (promise) => promise.then((envelope) => envelope.data);

export function getSettings(params) {
  return unwrap(axiosInstance.get('/settings', { params }));
}

export function updateSettings(params, payload) {
  return unwrap(axiosInstance.patch('/settings', payload, { params }));
}
