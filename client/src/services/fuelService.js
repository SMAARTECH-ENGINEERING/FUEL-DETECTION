import axiosClient from '@/api/axiosClient';
import { ENDPOINTS } from '@/constants/apiEndpoints';

const base = (vehicleId) => `${ENDPOINTS.FUEL}/vehicles/${vehicleId}`;

const getCurrentLevel = (vehicleId) => axiosClient.get(`${base(vehicleId)}/current`);

const getHistory = (vehicleId, params) => axiosClient.get(`${base(vehicleId)}/history`, { params });

const getEvents = (vehicleId, params) => axiosClient.get(`${base(vehicleId)}/events`, { params });

const getConsumption = (vehicleId, params) => axiosClient.get(`${base(vehicleId)}/consumption`, { params });

export default { getCurrentLevel, getHistory, getEvents, getConsumption };
