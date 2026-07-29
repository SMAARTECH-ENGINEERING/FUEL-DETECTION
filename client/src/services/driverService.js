import axiosClient from '@/api/axiosClient';
import { ENDPOINTS } from '@/constants/apiEndpoints';

const create = (payload) => axiosClient.post(ENDPOINTS.DRIVERS, payload);

const list = (params) => axiosClient.get(ENDPOINTS.DRIVERS, { params });

const getById = (id) => axiosClient.get(`${ENDPOINTS.DRIVERS}/${id}`);

const update = (id, payload) => axiosClient.patch(`${ENDPOINTS.DRIVERS}/${id}`, payload);

const terminate = (id) => axiosClient.delete(`${ENDPOINTS.DRIVERS}/${id}`);

const reactivate = (id) => axiosClient.patch(`${ENDPOINTS.DRIVERS}/${id}/reactivate`);

const uploadPhoto = (id, file) => {
  const formData = new FormData();
  formData.append('photo', file);
  return axiosClient.post(`${ENDPOINTS.DRIVERS}/${id}/photo`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export default { create, list, getById, update, terminate, reactivate, uploadPhoto };
