import * as SecureStore from 'expo-secure-store';

import { store } from '../redux/store';
import { setAuthTokenGetter, setRefreshHandler } from '../api/axiosInstance';
import { setAccessToken, forceLogout } from '../redux/slices/authSlice';
import { refreshAccessToken } from '../api/authApi';
import { SECURE_STORE_KEYS } from '../constants/config';

// Connects the framework-agnostic axios instance to redux + Secure Store.
// Call once, before the first API request can fire (see src/App.js).
export function initAuthSession() {
  setAuthTokenGetter(() => store.getState().auth.accessToken);

  setRefreshHandler(async () => {
    try {
      const { accessToken } = await refreshAccessToken();
      store.dispatch(setAccessToken(accessToken));
      if (store.getState().auth.rememberMe) {
        await SecureStore.setItemAsync(SECURE_STORE_KEYS.ACCESS_TOKEN, accessToken);
      }
      return accessToken;
    } catch (err) {
      store.dispatch(forceLogout());
      throw err;
    }
  });
}
