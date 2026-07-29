import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import authService from '@/services/authService';

// axiosClient's normalized error carries `original` (the raw AxiosError, used
// only by api/authInterceptors.js to read `.config` for retries) - it must
// never reach the Redux store, which requires serializable state.
const toSerializableError = (err) => ({
  statusCode: err.statusCode,
  message: err.message,
  errors: err.errors,
});

/**
 * Shared tail end of bootstrap/login/register: stores the token *before*
 * fetching permissions, not after the thunk fulfills - the axios request
 * interceptor reads the token from the store, so calling getMyPermissions()
 * first would go out with no Authorization header and 401 (silently
 * "fixed" by the reactive refresh interceptor, but at the cost of a wasted
 * extra refresh call every time). Centralized here so no thunk can forget it.
 */
const establishSession = async (dispatch, { user, accessToken }) => {
  dispatch(setAccessToken(accessToken));
  const { data: permData } = await authService.getMyPermissions();
  return { user, accessToken, permissions: permData.permissions };
};

/**
 * Runs once on app load. The access token never survives a page reload (it's
 * memory-only, by design), so the only way to know if a session exists is to
 * attempt a refresh - the browser will (or won't) attach the httpOnly cookie.
 */
export const bootstrapSession = createAsyncThunk(
  'auth/bootstrap',
  async (_, { dispatch, rejectWithValue }) => {
    try {
      const { data } = await authService.refreshToken();
      // getMe() is itself an authenticated call made *before* establishSession
      // runs, so it needs the token dispatched here too - establishSession's
      // own dispatch (for getMyPermissions) is one step too late for this one.
      dispatch(setAccessToken(data.accessToken));
      const { data: meData } = await authService.getMe();
      return establishSession(dispatch, { user: meData.user, accessToken: data.accessToken });
    } catch (err) {
      return rejectWithValue(toSerializableError(err));
    }
  },
  {
    // React 18 StrictMode double-invokes the mount effect that dispatches
    // this in dev, and the refresh endpoint *rotates* the token (the old one
    // becomes invalid the instant the new one is issued) - two concurrent
    // calls racing on the same not-yet-rotated cookie risk the backend's
    // reuse-detection revoking every session for the user. `condition` is
    // Redux Toolkit's documented guard against exactly this: skip entirely
    // once a bootstrap is already in flight or resolved.
    condition: (_, { getState }) => getState().auth.status === 'idle',
  }
);

export const login = createAsyncThunk('auth/login', async (credentials, { dispatch, rejectWithValue }) => {
  try {
    const { data } = await authService.login(credentials);
    return await establishSession(dispatch, data);
  } catch (err) {
    return rejectWithValue(toSerializableError(err));
  }
});

export const registerAccount = createAsyncThunk('auth/register', async (payload, { dispatch, rejectWithValue }) => {
  try {
    const { data } = await authService.register(payload);
    return await establishSession(dispatch, data);
  } catch (err) {
    return rejectWithValue(toSerializableError(err));
  }
});

export const logout = createAsyncThunk('auth/logout', async () => {
  try {
    await authService.logout();
  } catch {
    // Cookie/session may already be invalid server-side - local state still needs clearing.
  }
});

const initialState = {
  user: null,
  accessToken: null,
  permissions: [],
  // Only bootstrapSession drives this - per-submit login/register loading stays local to each form.
  status: 'idle', // idle | loading | authenticated | unauthenticated
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setAccessToken: (state, action) => {
      state.accessToken = action.payload;
    },
    // Merges fields into the current user without a round trip - e.g. Module
    // 7 dispatches { company: newCompany._id } right after creating a
    // company, so the Module 6 "no company yet" banner and any permission-
    // adjacent UI update immediately instead of needing a reload.
    updateCurrentUser: (state, action) => {
      if (state.user) Object.assign(state.user, action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(bootstrapSession.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(bootstrapSession.fulfilled, (state, action) => {
        state.status = 'authenticated';
        state.user = action.payload.user;
        state.accessToken = action.payload.accessToken;
        state.permissions = action.payload.permissions;
      })
      .addCase(bootstrapSession.rejected, (state) => {
        state.status = 'unauthenticated';
        state.user = null;
        state.accessToken = null;
        state.permissions = [];
      })
      .addCase(login.fulfilled, (state, action) => {
        state.status = 'authenticated';
        state.user = action.payload.user;
        state.accessToken = action.payload.accessToken;
        state.permissions = action.payload.permissions;
      })
      .addCase(registerAccount.fulfilled, (state, action) => {
        state.status = 'authenticated';
        state.user = action.payload.user;
        state.accessToken = action.payload.accessToken;
        state.permissions = action.payload.permissions;
      })
      .addCase(logout.fulfilled, (state) => {
        state.status = 'unauthenticated';
        state.user = null;
        state.accessToken = null;
        state.permissions = [];
      });
  },
});

export const { setAccessToken, updateCurrentUser } = authSlice.actions;

export const selectAuth = (state) => state.auth;
export const selectCurrentUser = (state) => state.auth.user;
export const selectIsAuthenticated = (state) => state.auth.status === 'authenticated';
export const selectIsBootstrapping = (state) => state.auth.status === 'idle' || state.auth.status === 'loading';

export default authSlice.reducer;
