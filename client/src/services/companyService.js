import axiosClient from '@/api/axiosClient';
import { ENDPOINTS } from '@/constants/apiEndpoints';

// list/deactivate/reactivate are super_admin-only (server/src/routes/company.routes.js)
// and out of scope here - a company_admin only ever manages their own company.
const create = (payload) => axiosClient.post(ENDPOINTS.COMPANIES, payload);

const getById = (id) => axiosClient.get(`${ENDPOINTS.COMPANIES}/${id}`);

const update = (id, payload) => axiosClient.patch(`${ENDPOINTS.COMPANIES}/${id}`, payload);

export default { create, getById, update };
