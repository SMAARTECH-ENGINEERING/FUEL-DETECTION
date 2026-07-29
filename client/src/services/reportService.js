import axiosClient from '@/api/axiosClient';
import { ENDPOINTS } from '@/constants/apiEndpoints';

const getFleetSummary = (params) => axiosClient.get(`${ENDPOINTS.REPORTS}/fleet-summary`, { params });
const getTripsReport = (params) => axiosClient.get(`${ENDPOINTS.REPORTS}/trips`, { params });
const getFuelReport = (params) => axiosClient.get(`${ENDPOINTS.REPORTS}/fuel`, { params });
const getTheftReport = (params) => axiosClient.get(`${ENDPOINTS.REPORTS}/theft`, { params });
const getMaintenanceReport = (params) => axiosClient.get(`${ENDPOINTS.REPORTS}/maintenance`, { params });
const getAlertsReport = (params) => axiosClient.get(`${ENDPOINTS.REPORTS}/alerts`, { params });

const REPORT_PATHS = {
  'fleet-summary': 'fleet-summary',
  trips: 'trips',
  fuel: 'fuel',
  theft: 'theft',
  maintenance: 'maintenance',
  alerts: 'alerts',
};

/**
 * CSV export hits the same endpoint with `format=csv` (the backend sends a
 * raw text/csv body instead of the JSON envelope - see axiosClient's
 * blob-aware interceptor branch) and triggers a browser download via a
 * temporary object URL, since there's no server-hosted file to link to.
 */
const downloadReportCsv = async (reportType, params) => {
  const { data: blob } = await axiosClient.get(`${ENDPOINTS.REPORTS}/${REPORT_PATHS[reportType]}`, {
    params: { ...params, format: 'csv' },
    responseType: 'blob',
  });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${reportType}-report.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

export default {
  getFleetSummary,
  getTripsReport,
  getFuelReport,
  getTheftReport,
  getMaintenanceReport,
  getAlertsReport,
  downloadReportCsv,
};
