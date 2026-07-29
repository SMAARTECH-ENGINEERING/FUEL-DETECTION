import axiosInstance from './axiosInstance';

const unwrap = (promise) => promise.then((envelope) => envelope.data);

export function getOverview(params) {
  return unwrap(axiosInstance.get('/dashboard/overview', { params }));
}

export function getTrends(params) {
  return unwrap(axiosInstance.get('/dashboard/trends', { params }));
}

export function getVehiclesOverview(params) {
  return unwrap(axiosInstance.get('/dashboard/vehicles', { params }));
}
