import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import * as companyApi from '../../api/companyApi';

// super_admin has no company of its own — many backend endpoints
// (dashboard, devices, geofences, maintenance, reports, predictions,
// billing...) require an explicit `company` query param for that role and
// 400 without one. This slice tracks "which company is super_admin
// currently viewing" so every module hits the same selection instead of
// re-solving it. Irrelevant for every other role (they're scoped server-side
// to their own company automatically).
export const fetchCompanies = createAsyncThunk('companyContext/fetchCompanies', async (_, { rejectWithValue }) => {
  try {
    const { data } = await companyApi.listCompanies();
    return data;
  } catch (err) {
    return rejectWithValue(err);
  }
});

const companyContextSlice = createSlice({
  name: 'companyContext',
  initialState: {
    companies: [],
    status: 'idle', // idle | loading | succeeded | failed
    error: null,
    selectedCompanyId: null,
  },
  reducers: {
    selectCompany(state, action) {
      state.selectedCompanyId = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCompanies.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchCompanies.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.companies = action.payload;
      })
      .addCase(fetchCompanies.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload?.message || 'Failed to load companies';
      });
  },
});

export const { selectCompany } = companyContextSlice.actions;
export default companyContextSlice.reducer;
