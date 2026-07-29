import axios from 'axios';
import { API_BASE_URL } from '@/constants/config';

/**
 * Single axios instance for the whole app.
 *
 * `withCredentials: true` is required because the backend sets the refresh
 * token as an httpOnly cookie (see server/src/helpers/cookie.helper.js) -
 * without it the browser will never send/receive that cookie cross-origin.
 *
 * Auth (Bearer header attachment + 401 refresh-and-retry queue) is added in
 * Module 2 via `injectAuthInterceptors(store)`, called once from main.jsx.
 * This file stays auth-agnostic on purpose so it can be unit tested and
 * reused before the auth slice exists.
 */
const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * The backend always responds with { success, statusCode, message, data, meta }
 * (server/src/utils/ApiResponse.js). Unwrap it here so every service module
 * just does `const { data } = await axiosClient.get(...)` and gets the real
 * payload directly, with `message`/`meta` still attached for callers that need them.
 */
axiosClient.interceptors.response.use(
  (response) => {
    // Module 17's CSV export (`responseType: 'blob'`) doesn't get the JSON
    // envelope at all - the backend sends a raw text/csv body for those
    // requests, so `response.data` is a Blob, not `{success, data, ...}`.
    // Unwrapping it the normal way below would silently produce `data:
    // undefined`. Every other request in the app is JSON, so this check is
    // safe to add without touching any existing caller's behavior.
    if (response.config.responseType === 'blob') {
      return { data: response.data, message: null, meta: null, statusCode: response.status };
    }

    const body = response.data;
    return { data: body?.data, message: body?.message, meta: body?.meta, statusCode: body?.statusCode };
  },
  (error) => {
    if (!error.response) {
      return Promise.reject({
        statusCode: 0,
        message: 'Network error - unable to reach the server. Check your connection.',
        errors: [],
      });
    }

    const body = error.response.data || {};
    return Promise.reject({
      statusCode: body.statusCode || error.response.status,
      message: body.message || 'Something went wrong.',
      errors: body.errors || [],
      original: error,
    });
  }
);

export default axiosClient;
