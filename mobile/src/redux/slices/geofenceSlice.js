import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import * as geofenceApi from '../../api/geofenceApi';

// List-only, same convention as vehicleSlice/driverSlice/deviceSlice/tripSlice/alertSlice.
export const fetchGeofences = createAsyncThunk(
  'geofences/fetch',
  async ({ params, append = false }, { rejectWithValue }) => {
    try {
      const { data, meta } = await geofenceApi.listGeofences(params);
      return { items: data, meta, append };
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);

const geofenceSlice = createSlice({
  name: 'geofences',
  initialState: {
    items: [],
    meta: null,
    status: 'idle', // idle | loading | loadingMore | refreshing | succeeded | failed
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchGeofences.pending, (state, action) => {
        if (action.meta.arg.append) {
          state.status = 'loadingMore';
        } else if (state.items.length > 0) {
          state.status = 'refreshing';
        } else {
          state.status = 'loading';
        }
        state.error = null;
      })
      .addCase(fetchGeofences.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.meta = action.payload.meta;
        state.items = action.payload.append ? [...state.items, ...action.payload.items] : action.payload.items;
      })
      .addCase(fetchGeofences.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload?.message || 'Failed to load geofences';
      });
  },
});

export default geofenceSlice.reducer;
