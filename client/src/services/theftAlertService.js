import axiosClient from '@/api/axiosClient';
import { ENDPOINTS } from '@/constants/apiEndpoints';

const updateStatus = (id, payload) => axiosClient.patch(`${ENDPOINTS.THEFT_ALERTS}/${id}/status`, payload);

export default { updateStatus };
