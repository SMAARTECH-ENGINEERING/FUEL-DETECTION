import axiosClient from '@/api/axiosClient';
import { ENDPOINTS } from '@/constants/apiEndpoints';

const list = (params) => axiosClient.get(ENDPOINTS.NOTIFICATIONS, { params });

const getUnreadCount = () => axiosClient.get(`${ENDPOINTS.NOTIFICATIONS}/unread-count`);

const markAsRead = (id) => axiosClient.patch(`${ENDPOINTS.NOTIFICATIONS}/${id}/read`);

const markAllAsRead = () => axiosClient.patch(`${ENDPOINTS.NOTIFICATIONS}/mark-all-read`);

export default { list, getUnreadCount, markAsRead, markAllAsRead };
