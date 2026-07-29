import axiosInstance from './axiosInstance';

const unwrap = (promise) => promise.then((envelope) => envelope.data);

// No company filter exists on this endpoint (not even for super_admin), and
// its response never includes `company` per record. TrackingScreen doesn't
// actually use this — it gets an already-correctly-scoped vehicle+location
// snapshot from dashboardApi.getVehiclesOverview (Module 4) instead, and
// layers live socket updates on top. Kept here for completeness / a future
// unscoped cross-company view, since it's a real, distinct backend route.
export function getFleetLocations() {
  return unwrap(axiosInstance.get('/gps/fleet'));
}

export function getCurrentLocation(vehicleId) {
  return unwrap(axiosInstance.get(`/gps/vehicles/${vehicleId}/current`));
}

export function getHistory(vehicleId, params) {
  return axiosInstance.get(`/gps/vehicles/${vehicleId}/history`, { params });
}
