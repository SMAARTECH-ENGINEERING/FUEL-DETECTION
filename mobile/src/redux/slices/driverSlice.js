import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import * as driverApi from '../../api/driverApi';

// List-only, same convention as vehicleSlice/userManagementSlice.
export const fetchDrivers = createAsyncThunk(
  'drivers/fetch',
  async ({ params, append = false }, { rejectWithValue }) => {
    try {
      const { data, meta } = await driverApi.listDrivers(params);
      return { items: data, meta, append };
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);

const driverSlice = createSlice({
  name: 'drivers',
  initialState: {
    items: [],
    meta: null,
    status: 'idle', // idle | loading | loadingMore | refreshing | succeeded | failed
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchDrivers.pending, (state, action) => {
        if (action.meta.arg.append) {
          state.status = 'loadingMore';
        } else if (state.items.length > 0) {
          state.status = 'refreshing';
        } else {
          state.status = 'loading';
        }
        state.error = null;
      })
      .addCase(fetchDrivers.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.meta = action.payload.meta;
        state.items = action.payload.append ? [...state.items, ...action.payload.items] : action.payload.items;
      })
      .addCase(fetchDrivers.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload?.message || 'Failed to load drivers';
      });
  },
});

export default driverSlice.reducer;
