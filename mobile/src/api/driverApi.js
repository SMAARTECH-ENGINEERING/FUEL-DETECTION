import axiosInstance from './axiosInstance';

const unwrapDriver = (promise) => promise.then((envelope) => envelope.data.driver);

// Paginated list — caller needs both `data` and `meta` (see companyApi.js /
// userApi.js / vehicleApi.js for the same convention). No default filters
// here; callers that want e.g. "active only" (like VehicleDetailScreen's
// assign-driver picker) pass that explicitly.
export function listDrivers(params) {
  return axiosInstance.get('/drivers', { params });
}

export function createDriver(payload) {
  return unwrapDriver(axiosInstance.post('/drivers', payload));
}

export function getDriverById(id) {
  return unwrapDriver(axiosInstance.get(`/drivers/${id}`));
}

export function updateDriver(id, payload) {
  return unwrapDriver(axiosInstance.patch(`/drivers/${id}`, payload));
}

export function terminateDriver(id) {
  return unwrapDriver(axiosInstance.delete(`/drivers/${id}`));
}

export function reactivateDriver(id) {
  return unwrapDriver(axiosInstance.patch(`/drivers/${id}/reactivate`));
}

export function uploadDriverPhoto(id, imageAsset) {
  const formData = new FormData();
  formData.append('photo', {
    uri: imageAsset.uri,
    name: imageAsset.fileName || `driver-${id}.jpg`,
    type: imageAsset.mimeType || 'image/jpeg',
  });
  return unwrapDriver(
    axiosInstance.post(`/drivers/${id}/photo`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  );
}
