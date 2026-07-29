import axiosInstance from './axiosInstance';

const unwrapDevice = (promise) => promise.then((envelope) => envelope.data.device);

// Paginated list — caller needs both `data` and `meta` (see vehicleApi.js /
// driverApi.js for the same convention).
export function listDevices(params) {
  return axiosInstance.get('/devices', { params });
}

export function createDevice(payload) {
  return unwrapDevice(axiosInstance.post('/devices', payload));
}

export function getDeviceById(id) {
  return unwrapDevice(axiosInstance.get(`/devices/${id}`));
}

export function updateDevice(id, payload) {
  return unwrapDevice(axiosInstance.patch(`/devices/${id}`, payload));
}

export function decommissionDevice(id) {
  return unwrapDevice(axiosInstance.delete(`/devices/${id}`));
}

export function reactivateDevice(id) {
  return unwrapDevice(axiosInstance.patch(`/devices/${id}/reactivate`));
}

export function installDevice(id, vehicleId) {
  return unwrapDevice(axiosInstance.post(`/devices/${id}/install`, { vehicleId }));
}

export function uninstallDevice(id) {
  return unwrapDevice(axiosInstance.post(`/devices/${id}/uninstall`));
}

// Returns the raw one-time API key string — never persisted client-side,
// never retrievable again after this call.
export function generateApiKey(id) {
  return axiosInstance.post(`/devices/${id}/api-key`).then((envelope) => envelope.data.apiKey);
}
