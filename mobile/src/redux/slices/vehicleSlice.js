import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import * as vehicleApi from '../../api/vehicleApi';

// List-only, same convention as userManagementSlice — mutations (create,
// update, retire, assign/unassign driver, photo upload) are one-off calls
// made directly from their screens with local component state, and this
// list refreshes via focus-refetch afterwards.
export const fetchVehicles = createAsyncThunk(
  'vehicles/fetch',
  async ({ params, append = false }, { rejectWithValue }) => {
    try {
      const { data, meta } = await vehicleApi.listVehicles(params);
      return { items: data, meta, append };
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);

const vehicleSlice = createSlice({
  name: 'vehicles',
  initialState: {
    items: [],
    meta: null,
    status: 'idle', // idle | loading | loadingMore | refreshing | succeeded | failed
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchVehicles.pending, (state, action) => {
        if (action.meta.arg.append) {
          state.status = 'loadingMore';
        } else if (state.items.length > 0) {
          state.status = 'refreshing';
        } else {
          state.status = 'loading';
        }
        state.error = null;
      })
      .addCase(fetchVehicles.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.meta = action.payload.meta;
        state.items = action.payload.append ? [...state.items, ...action.payload.items] : action.payload.items;
      })
      .addCase(fetchVehicles.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload?.message || 'Failed to load vehicles';
      });
  },
});

export default vehicleSlice.reducer;
