import axiosClient from '@/api/axiosClient';
import { ENDPOINTS } from '@/constants/apiEndpoints';

const getFleetLocations = () => axiosClient.get(`${ENDPOINTS.GPS}/fleet`);

const getCurrentLocation = (vehicleId) => axiosClient.get(`${ENDPOINTS.GPS}/vehicles/${vehicleId}/current`);

const getHistory = (vehicleId, params) => axiosClient.get(`${ENDPOINTS.GPS}/vehicles/${vehicleId}/history`, { params });

export default { getFleetLocations, getCurrentLocation, getHistory };
