import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import * as dashboardApi from '../../api/dashboardApi';

export const fetchDashboard = createAsyncThunk(
  'dashboard/fetch',
  async ({ params, isRefresh } = { params: {} }, { rejectWithValue }) => {
    try {
      const [overview, trends] = await Promise.all([
        dashboardApi.getOverview(params),
        dashboardApi.getTrends(params),
      ]);
      return { overview, trends };
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState: {
    status: 'idle', // idle | loading | refreshing | succeeded | failed
    error: null,
    overview: null,
    trends: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchDashboard.pending, (state, action) => {
        state.status = action.meta.arg?.isRefresh ? 'refreshing' : 'loading';
        state.error = null;
      })
      .addCase(fetchDashboard.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.overview = action.payload.overview;
        state.trends = action.payload.trends;
      })
      .addCase(fetchDashboard.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload?.message || 'Failed to load dashboard';
      });
  },
});

export default dashboardSlice.reducer;
