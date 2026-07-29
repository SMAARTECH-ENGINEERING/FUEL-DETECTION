import axiosClient from '@/api/axiosClient';
import { ENDPOINTS } from '@/constants/apiEndpoints';

const list = (params) => axiosClient.get(ENDPOINTS.ALERTS, { params });

const getById = (id) => axiosClient.get(`${ENDPOINTS.ALERTS}/${id}`);

const markAsRead = (id) => axiosClient.patch(`${ENDPOINTS.ALERTS}/${id}/read`);

const markAsUnread = (id) => axiosClient.patch(`${ENDPOINTS.ALERTS}/${id}/unread`);

const dismiss = (id) => axiosClient.patch(`${ENDPOINTS.ALERTS}/${id}/dismiss`);

const markAllAsRead = () => axiosClient.patch(`${ENDPOINTS.ALERTS}/mark-all-read`);

export default { list, getById, markAsRead, markAsUnread, dismiss, markAllAsRead };
