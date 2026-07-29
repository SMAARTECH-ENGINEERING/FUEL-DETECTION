import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import * as tripApi from '../../api/tripApi';

// List-only, same convention as vehicleSlice/driverSlice/deviceSlice.
export const fetchTrips = createAsyncThunk(
  'trips/fetch',
  async ({ params, append = false }, { rejectWithValue }) => {
    try {
      const { data, meta } = await tripApi.listTrips(params);
      return { items: data, meta, append };
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);

const tripSlice = createSlice({
  name: 'trips',
  initialState: {
    items: [],
    meta: null,
    status: 'idle', // idle | loading | loadingMore | refreshing | succeeded | failed
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchTrips.pending, (state, action) => {
        if (action.meta.arg.append) {
          state.status = 'loadingMore';
        } else if (state.items.length > 0) {
          state.status = 'refreshing';
        } else {
          state.status = 'loading';
        }
        state.error = null;
      })
      .addCase(fetchTrips.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.meta = action.payload.meta;
        state.items = action.payload.append ? [...state.items, ...action.payload.items] : action.payload.items;
      })
      .addCase(fetchTrips.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload?.message || 'Failed to load trips';
      });
  },
});

export default tripSlice.reducer;
