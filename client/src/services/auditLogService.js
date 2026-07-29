import axiosClient from '@/api/axiosClient';
import { ENDPOINTS } from '@/constants/apiEndpoints';

const list = (params) => axiosClient.get(ENDPOINTS.AUDIT_LOGS, { params });
const getById = (id) => axiosClient.get(`${ENDPOINTS.AUDIT_LOGS}/${id}`);

export default { list, getById };
