import axiosClient from '@/api/axiosClient';
import { ENDPOINTS } from '@/constants/apiEndpoints';

const list = (params) => axiosClient.get(ENDPOINTS.TRIPS, { params });

const getById = (id) => axiosClient.get(`${ENDPOINTS.TRIPS}/${id}`);

export default { list, getById };
