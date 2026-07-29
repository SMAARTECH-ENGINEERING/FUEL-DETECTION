import { jwtDecode } from 'jwt-decode';
import axiosClient from './axiosClient';
import { store } from '@/redux/store';
import { setAccessToken, logout } from '@/redux/slices/authSlice';
import authService from '@/services/authService';

// These never get a Bearer header retried against them - refreshing a
// refresh-token/login/register/forgot/reset call makes no sense and would loop.
const EXCLUDED_PATHS = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh-token',
  '/auth/forgot-password',
  '/auth/reset-password',
];
const isExcluded = (url = '') => EXCLUDED_PATHS.some((path) => url.includes(path));

let isRefreshing = false;
let refreshQueue = [];

const flushQueue = (error, token) => {
  refreshQueue.forEach(({ resolve, reject }) => (error ? reject(error) : resolve(token)));
  refreshQueue = [];
};

let proactiveRefreshTimer = null;

/** Refreshes ~60s before the access token expires, so an open dashboard tab never hits a hard 401. */
const scheduleProactiveRefresh = (accessToken) => {
  clearTimeout(proactiveRefreshTimer);
  if (!accessToken) return;

  try {
    const { exp } = jwtDecode(accessToken);
    const msUntilRefresh = exp * 1000 - Date.now() - 60_000;
    if (msUntilRefresh <= 0) return;

    proactiveRefreshTimer = setTimeout(async () => {
      try {
        const { data } = await authService.refreshToken();
        store.dispatch(setAccessToken(data.accessToken));
      } catch {
        store.dispatch(logout());
      }
    }, msUntilRefresh);
  } catch {
    // Undecodable token - the reactive 401 handler below still covers this case.
  }
};

export const injectAuthInterceptors = () => {
  axiosClient.interceptors.request.use((config) => {
    const { accessToken } = store.getState().auth;
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  });

  axiosClient.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error?.original?.config;

      if (!originalRequest || error.statusCode !== 401 || isExcluded(originalRequest.url) || originalRequest._retry) {
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => refreshQueue.push({ resolve, reject })).then((token) => {
          originalRequest._retry = true;
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return axiosClient(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const { data } = await authService.refreshToken();
        store.dispatch(setAccessToken(data.accessToken));
        flushQueue(null, data.accessToken);
        originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
        return axiosClient(originalRequest);
      } catch (refreshError) {
        flushQueue(refreshError, null);
        store.dispatch(logout());
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }
  );

  let lastSeenToken;
  store.subscribe(() => {
    const { accessToken } = store.getState().auth;
    if (accessToken !== lastSeenToken) {
      lastSeenToken = accessToken;
      scheduleProactiveRefresh(accessToken);
    }
  });
};
