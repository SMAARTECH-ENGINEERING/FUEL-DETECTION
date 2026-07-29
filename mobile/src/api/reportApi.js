import axiosInstance from './axiosInstance';
import { REPORT_TYPES } from '../constants/report';

const pathFor = (type) => REPORT_TYPES.find((r) => r.key === type)?.path;

export function getReport(type, params) {
  return axiosInstance.get(pathFor(type), { params }).then((envelope) => envelope.data);
}

// The backend sends a raw text/csv file (not the usual JSON envelope) when
// format=csv — responseType: 'text' stops axios from trying (and failing)
// to JSON.parse it. axiosInstance's response interceptor still just returns
// `response.data`, which here is already the plain CSV string.
export function downloadReportCsv(type, params) {
  return axiosInstance.get(pathFor(type), {
    params: { ...params, format: 'csv' },
    responseType: 'text',
  });
}
