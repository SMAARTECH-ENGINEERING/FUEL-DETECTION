import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import * as SecureStore from 'expo-secure-store';

import * as authApi from '../../api/authApi';
import { SECURE_STORE_KEYS } from '../../constants/config';

async function clearStoredSession() {
  await SecureStore.deleteItemAsync(SECURE_STORE_KEYS.ACCESS_TOKEN);
  await SecureStore.deleteItemAsync(SECURE_STORE_KEYS.REMEMBER_ME);
}

// Called once on app start. Only attempts to resume a session if the user
// previously checked "Remember Me" — an unchecked session is intentionally
// not restored, even though the stored access token might still be valid.
export const bootstrapSession = createAsyncThunk('auth/bootstrap', async (_, { dispatch }) => {
  const [storedToken, storedRememberMe] = await Promise.all([
    SecureStore.getItemAsync(SECURE_STORE_KEYS.ACCESS_TOKEN),
    SecureStore.getItemAsync(SECURE_STORE_KEYS.REMEMBER_ME),
  ]);

  if (!storedToken || storedRememberMe !== 'true') {
    return null;
  }

  // Set optimistically so the axios token getter picks it up before /me
  // fires — the response interceptor's refresh flow covers the case where
  // this token already expired.
  dispatch(setAccessToken(storedToken));

  try {
    const { user } = await authApi.fetchCurrentUser();
    return { user, accessToken: storedToken };
  } catch {
    await clearStoredSession();
    return null;
  }
});

export const loginUser = createAsyncThunk(
  'auth/login',
  async ({ email, password, rememberMe }, { rejectWithValue }) => {
    try {
      const { user, accessToken } = await authApi.login({ email, password });
      if (rememberMe) {
        await SecureStore.setItemAsync(SECURE_STORE_KEYS.ACCESS_TOKEN, accessToken);
        await SecureStore.setItemAsync(SECURE_STORE_KEYS.REMEMBER_ME, 'true');
      } else {
        await clearStoredSession();
      }
      return { user, accessToken, rememberMe };
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);

// `message`, if given, is shown on the Login screen after this logout
// completes — e.g. ChangePasswordScreen passes "Password changed, please
// log in again" since the backend revokes the refresh cookie on password
// change, same as a forced session expiry, just for a different reason.
export const logoutUser = createAsyncThunk('auth/logout', async ({ message } = {}) => {
  try {
    await authApi.logout();
  } catch {
    // best-effort — local session is cleared regardless of API outcome
  }
  await clearStoredSession();
  return { message: message || null };
});

// Invoked by src/services/authSession.js when a refresh attempt fails
// (refresh token expired/revoked) — distinct from a user-initiated logout
// so the UI can explain why they were signed out.
export const forceLogout = createAsyncThunk('auth/forceLogout', async () => {
  await clearStoredSession();
});

const initialState = {
  status: 'idle', // idle | loading | succeeded | failed
  error: null,
  user: null,
  role: null,
  accessToken: null,
  isAuthenticated: false,
  rememberMe: false,
  logoutMessage: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setAccessToken(state, action) {
      state.accessToken = action.payload;
    },
    // ProfileHomeScreen reads `auth.user` directly, so a successful
    // self-edit (name/phone) needs to land here to show up immediately
    // instead of waiting for the next /auth/me refetch.
    updateCurrentUser(state, action) {
      if (state.user) state.user = { ...state.user, ...action.payload };
    },
    dismissLogoutMessage(state) {
      state.logoutMessage = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(bootstrapSession.fulfilled, (state, action) => {
        if (action.payload) {
          state.user = action.payload.user;
          state.role = action.payload.user.role;
          state.accessToken = action.payload.accessToken;
          state.isAuthenticated = true;
          state.rememberMe = true;
        }
      })
      .addCase(loginUser.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.user = action.payload.user;
        state.role = action.payload.user.role;
        state.accessToken = action.payload.accessToken;
        state.isAuthenticated = true;
        state.rememberMe = action.payload.rememberMe;
        state.logoutMessage = null;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload?.message || 'Login failed. Please try again.';
      })
      .addCase(logoutUser.fulfilled, (state, action) => ({
        ...initialState,
        logoutMessage: action.payload?.message || null,
      }))
      .addCase(forceLogout.fulfilled, () => ({
        ...initialState,
        logoutMessage: 'Your session has expired. Please log in again.',
      }));
  },
});

export const { setAccessToken, updateCurrentUser, dismissLogoutMessage } = authSlice.actions;
export default authSlice.reducer;
