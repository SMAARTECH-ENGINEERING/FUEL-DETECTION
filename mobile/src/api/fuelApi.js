import axiosInstance from './axiosInstance';

const unwrap = (promise) => promise.then((envelope) => envelope.data);

export function getCurrentLevel(vehicleId) {
  return unwrap(axiosInstance.get(`/fuel/vehicles/${vehicleId}/current`));
}

// Returns the raw envelope (caller needs `data` + `meta`).
export function getHistory(vehicleId, params) {
  return axiosInstance.get(`/fuel/vehicles/${vehicleId}/history`, { params });
}

export function getEvents(vehicleId, params) {
  return axiosInstance.get(`/fuel/vehicles/${vehicleId}/events`, { params });
}

export function getConsumption(vehicleId, params) {
  return unwrap(axiosInstance.get(`/fuel/vehicles/${vehicleId}/consumption`, { params }));
}
