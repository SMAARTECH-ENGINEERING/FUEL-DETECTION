import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import * as SecureStore from 'expo-secure-store';

import { SECURE_STORE_KEYS } from '../../constants/config';
import { UNIT_SYSTEMS } from '../../utils/units';

// Device/app preferences — entirely client-side, no backend endpoint exists
// for any of these (distinct from the company-level Settings resource in
// settingsApi.js). Persisted as one JSON blob in Secure Store; not sensitive
// data, but Secure Store was already the app's storage primitive (Module 3)
// and adding a second storage mechanism (e.g. AsyncStorage) for this alone
// wasn't worth it.
const DEFAULT_PREFERENCES = {
  theme: 'system', // 'system' | 'light' | 'dark'
  units: UNIT_SYSTEMS.METRIC,
  notificationsEnabled: true, // gates local notification banners only — the in-app list/badge always update regardless
};

export const bootstrapPreferences = createAsyncThunk('settings/bootstrap', async () => {
  const stored = await SecureStore.getItemAsync(SECURE_STORE_KEYS.APP_PREFERENCES);
  if (!stored) return null;
  try {
    return JSON.parse(stored);
  } catch {
    return null;
  }
});

export const updatePreferences = createAsyncThunk('settings/update', async (partial, { getState }) => {
  const next = { ...getState().settings, ...partial };
  delete next.status;
  await SecureStore.setItemAsync(SECURE_STORE_KEYS.APP_PREFERENCES, JSON.stringify(next));
  return partial;
});

const settingsSlice = createSlice({
  name: 'settings',
  initialState: { ...DEFAULT_PREFERENCES, status: 'idle' },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(bootstrapPreferences.fulfilled, (state, action) => {
        if (action.payload) Object.assign(state, action.payload);
        state.status = 'ready';
      })
      .addCase(updatePreferences.fulfilled, (state, action) => {
        Object.assign(state, action.payload);
      });
  },
});

export default settingsSlice.reducer;
