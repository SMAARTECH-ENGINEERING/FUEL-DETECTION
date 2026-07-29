import axiosInstance from './axiosInstance';

const unwrapVehicle = (promise) => promise.then((envelope) => envelope.data.vehicle);

// Paginated list — caller needs both `data` and `meta` (see companyApi.js /
// userApi.js for the same convention).
export function listVehicles(params) {
  return axiosInstance.get('/vehicles', { params });
}

export function createVehicle(payload) {
  return unwrapVehicle(axiosInstance.post('/vehicles', payload));
}

export function getVehicleById(id) {
  return unwrapVehicle(axiosInstance.get(`/vehicles/${id}`));
}

export function updateVehicle(id, payload) {
  return unwrapVehicle(axiosInstance.patch(`/vehicles/${id}`, payload));
}

export function retireVehicle(id) {
  return unwrapVehicle(axiosInstance.delete(`/vehicles/${id}`));
}

export function reactivateVehicle(id) {
  return unwrapVehicle(axiosInstance.patch(`/vehicles/${id}/reactivate`));
}

export function assignDriver(id, driverId) {
  return unwrapVehicle(axiosInstance.post(`/vehicles/${id}/assign-driver`, { driverId }));
}

export function unassignDriver(id) {
  return unwrapVehicle(axiosInstance.post(`/vehicles/${id}/unassign-driver`));
}

export function uploadVehiclePhoto(id, imageAsset) {
  const formData = new FormData();
  formData.append('photo', {
    uri: imageAsset.uri,
    name: imageAsset.fileName || `vehicle-${id}.jpg`,
    type: imageAsset.mimeType || 'image/jpeg',
  });
  return unwrapVehicle(
    axiosInstance.post(`/vehicles/${id}/photo`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  );
}
