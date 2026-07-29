import axiosClient from '@/api/axiosClient';
import { ENDPOINTS } from '@/constants/apiEndpoints';

const create = (payload) => axiosClient.post(ENDPOINTS.DEVICES, payload);

const list = (params) => axiosClient.get(ENDPOINTS.DEVICES, { params });

const getById = (id) => axiosClient.get(`${ENDPOINTS.DEVICES}/${id}`);

const update = (id, payload) => axiosClient.patch(`${ENDPOINTS.DEVICES}/${id}`, payload);

const decommission = (id) => axiosClient.delete(`${ENDPOINTS.DEVICES}/${id}`);

const reactivate = (id) => axiosClient.patch(`${ENDPOINTS.DEVICES}/${id}/reactivate`);

const install = (id, vehicleId) => axiosClient.post(`${ENDPOINTS.DEVICES}/${id}/install`, { vehicleId });

const uninstall = (id) => axiosClient.post(`${ENDPOINTS.DEVICES}/${id}/uninstall`);

const generateApiKey = (id) => axiosClient.post(`${ENDPOINTS.DEVICES}/${id}/api-key`);

export default { create, list, getById, update, decommission, reactivate, install, uninstall, generateApiKey };
