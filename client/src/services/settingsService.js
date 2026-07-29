import axiosClient from '@/api/axiosClient';
import { ENDPOINTS } from '@/constants/apiEndpoints';

const get = () => axiosClient.get(ENDPOINTS.SETTINGS);
const update = (payload) => axiosClient.patch(ENDPOINTS.SETTINGS, payload);

export default { get, update };
