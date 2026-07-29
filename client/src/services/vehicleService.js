import axiosClient from '@/api/axiosClient';
import { ENDPOINTS } from '@/constants/apiEndpoints';

const create = (payload) => axiosClient.post(ENDPOINTS.VEHICLES, payload);

const list = (params) => axiosClient.get(ENDPOINTS.VEHICLES, { params });

const getById = (id) => axiosClient.get(`${ENDPOINTS.VEHICLES}/${id}`);

const update = (id, payload) => axiosClient.patch(`${ENDPOINTS.VEHICLES}/${id}`, payload);

const retire = (id) => axiosClient.delete(`${ENDPOINTS.VEHICLES}/${id}`);

const reactivate = (id) => axiosClient.patch(`${ENDPOINTS.VEHICLES}/${id}/reactivate`);

const assignDriver = (id, driverId) => axiosClient.post(`${ENDPOINTS.VEHICLES}/${id}/assign-driver`, { driverId });

const unassignDriver = (id) => axiosClient.post(`${ENDPOINTS.VEHICLES}/${id}/unassign-driver`);

const uploadPhoto = (id, file) => {
  const formData = new FormData();
  formData.append('photo', file);
  return axiosClient.post(`${ENDPOINTS.VEHICLES}/${id}/photo`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export default { create, list, getById, update, retire, reactivate, assignDriver, unassignDriver, uploadPhoto };
