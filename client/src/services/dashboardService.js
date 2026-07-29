import axiosClient from '@/api/axiosClient';
import { ENDPOINTS } from '@/constants/apiEndpoints';

const getOverview = (params) => axiosClient.get(`${ENDPOINTS.DASHBOARD}/overview`, { params });
const getTrends = (params) => axiosClient.get(`${ENDPOINTS.DASHBOARD}/trends`, { params });
const getVehiclesOverview = (params) => axiosClient.get(`${ENDPOINTS.DASHBOARD}/vehicles`, { params });

export default { getOverview, getTrends, getVehiclesOverview };
