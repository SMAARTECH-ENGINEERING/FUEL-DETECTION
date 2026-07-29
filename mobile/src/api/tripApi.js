import axiosInstance from './axiosInstance';

const unwrap = (promise) => promise.then((envelope) => envelope.data);

// Trips are entirely server-detected from telemetry (see trip.service.js's
// eventBus listener) — there is no create/update/delete here, only reads.
// Note: for `driver` role, the backend auto-scopes this to their own trips
// (via their driver profile), no client-side filtering needed.
export function listTrips(params) {
  return axiosInstance.get('/trips', { params });
}

export function getTripById(id) {
  return unwrap(axiosInstance.get(`/trips/${id}`)).then((data) => data.trip);
}

export function getCurrentTrip(vehicleId) {
  return unwrap(axiosInstance.get(`/trips/vehicles/${vehicleId}/current`)).then((data) => data.trip);
}
