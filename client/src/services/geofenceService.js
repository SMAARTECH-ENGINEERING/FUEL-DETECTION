import axiosClient from '@/api/axiosClient';
import { ENDPOINTS } from '@/constants/apiEndpoints';

const create = (payload) => axiosClient.post(ENDPOINTS.GEOFENCES, payload);

const list = (params) => axiosClient.get(ENDPOINTS.GEOFENCES, { params });

const getById = (id) => axiosClient.get(`${ENDPOINTS.GEOFENCES}/${id}`);

const update = (id, payload) => axiosClient.patch(`${ENDPOINTS.GEOFENCES}/${id}`, payload);

const deactivate = (id) => axiosClient.delete(`${ENDPOINTS.GEOFENCES}/${id}`);

const reactivate = (id) => axiosClient.patch(`${ENDPOINTS.GEOFENCES}/${id}/reactivate`);

const listEvents = (id, params) => axiosClient.get(`${ENDPOINTS.GEOFENCES}/${id}/events`, { params });

export default { create, list, getById, update, deactivate, reactivate, listEvents };
