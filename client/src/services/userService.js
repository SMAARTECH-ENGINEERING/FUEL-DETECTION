import axiosClient from '@/api/axiosClient';
import { ENDPOINTS } from '@/constants/apiEndpoints';

const create = (payload) => axiosClient.post(ENDPOINTS.USERS, payload);

const list = (params) => axiosClient.get(ENDPOINTS.USERS, { params });

const getById = (id) => axiosClient.get(`${ENDPOINTS.USERS}/${id}`);

const update = (id, payload) => axiosClient.patch(`${ENDPOINTS.USERS}/${id}`, payload);

const deactivate = (id) => axiosClient.delete(`${ENDPOINTS.USERS}/${id}`);

const reactivate = (id) => axiosClient.patch(`${ENDPOINTS.USERS}/${id}/reactivate`);

export default { create, list, getById, update, deactivate, reactivate };
