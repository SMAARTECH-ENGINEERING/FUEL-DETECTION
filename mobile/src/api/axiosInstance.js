import axios from 'axios';
import { API_TIMEOUT, API_URL } from '../constants/config';

// Injected by src/services/authSession.js (avoids a circular import between
// the axios instance and the redux auth slice).
let getAccessToken = () => null;
let refreshHandler = null;

export function setAuthTokenGetter(fn) {
  getAccessToken = fn;
}

// fn: () => Promise<string> — resolves the new access token, or throws/
// rejects if the refresh token is itself invalid/expired.
export function setRefreshHandler(fn) {
  refreshHandler = fn;
}

const axiosInstance = axios.create({
  baseURL: API_URL,
  timeout: API_TIMEOUT,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
  // Relies on the platform's native cookie jar (OkHttp on Android,
  // NSURLSession on iOS) carrying the httpOnly refresh cookie the same way
  // a browser would, including across app restarts — verify this on a real
  // device/emulator; see README "Known items for later modules".
  withCredentials: true,
});

function normalizeError(data, status) {
  return {
    statusCode: data?.statusCode ?? status ?? null,
    message: data?.message || 'Something went wrong. Please try again.',
    errors: data?.errors || [],
  };
}

axiosInstance.interceptors.request.use((requestConfig) => {
  const token = getAccessToken();
  if (token) {
    requestConfig.headers.Authorization = `Bearer ${token}`;
  }
  return requestConfig;
});

let isRefreshing = false;
let pendingQueue = [];

axiosInstance.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    if (!error.response) {
      return Promise.reject({
        statusCode: null,
        message: 'Network error. Please check your connection and try again.',
        errors: [],
      });
    }

    const { status, data } = error.response;
    const originalRequest = error.config;
    const isAuthEndpoint = /\/auth\/(login|refresh-token)$/.test(originalRequest?.url || '');

    const retryWithToken = (token) => {
      originalRequest.headers.Authorization = `Bearer ${token}`;
      return axiosInstance(originalRequest);
    };

    if (status === 401 && refreshHandler && originalRequest && !originalRequest._retry && !isAuthEndpoint) {
      originalRequest._retry = true;

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          pendingQueue.push({ resolve, reject });
        }).then(retryWithToken);
      }

      isRefreshing = true;
      try {
        const newToken = await refreshHandler();
        pendingQueue.forEach((p) => p.resolve(newToken));
        pendingQueue = [];
        return retryWithToken(newToken);
      } catch (refreshError) {
        // refreshHandler's own request already passed through this same
        // interceptor (and hit the isAuthEndpoint branch below), so
        // refreshError is already a normalized {statusCode, message, errors}.
        pendingQueue.forEach((p) => p.reject(refreshError));
        pendingQueue = [];
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(normalizeError(data, status));
  }
);

export default axiosInstance;
