import axiosClient from '@/api/axiosClient';
import { ENDPOINTS } from '@/constants/apiEndpoints';

const SCHEDULES = `${ENDPOINTS.MAINTENANCE}/schedules`;
const RECORDS = `${ENDPOINTS.MAINTENANCE}/records`;

const createSchedule = (payload) => axiosClient.post(SCHEDULES, payload);
const listSchedules = (params) => axiosClient.get(SCHEDULES, { params });
const getScheduleById = (id) => axiosClient.get(`${SCHEDULES}/${id}`);
const updateSchedule = (id, payload) => axiosClient.patch(`${SCHEDULES}/${id}`, payload);
const deactivateSchedule = (id) => axiosClient.delete(`${SCHEDULES}/${id}`);
const reactivateSchedule = (id) => axiosClient.patch(`${SCHEDULES}/${id}/reactivate`);
const listDueSchedules = () => axiosClient.get(`${SCHEDULES}/due`);

const createRecord = (payload) => axiosClient.post(RECORDS, payload);
const listRecords = (params) => axiosClient.get(RECORDS, { params });
const getRecordById = (id) => axiosClient.get(`${RECORDS}/${id}`);

export default {
  createSchedule,
  listSchedules,
  getScheduleById,
  updateSchedule,
  deactivateSchedule,
  reactivateSchedule,
  listDueSchedules,
  createRecord,
  listRecords,
  getRecordById,
};
