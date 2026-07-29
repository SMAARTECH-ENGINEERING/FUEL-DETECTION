import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import * as userApi from '../../api/userApi';

// Owns the list only — Invite/Edit screens call userApi directly with local
// component state (same one-off-form convention as ForgotPassword/
// ResetPassword in Module 3), and refresh this list via focus-refetch
// instead of pushing mutation results back into this slice.
export const fetchUsers = createAsyncThunk(
  'userManagement/fetchUsers',
  async ({ params, append = false }, { rejectWithValue }) => {
    try {
      const { data, meta } = await userApi.listUsers(params);
      return { items: data, meta, append };
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);

const userManagementSlice = createSlice({
  name: 'userManagement',
  initialState: {
    items: [],
    meta: null,
    status: 'idle', // idle | loading | loadingMore | refreshing | succeeded | failed
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchUsers.pending, (state, action) => {
        if (action.meta.arg.append) {
          state.status = 'loadingMore';
        } else if (state.items.length > 0) {
          state.status = 'refreshing';
        } else {
          state.status = 'loading';
        }
        state.error = null;
      })
      .addCase(fetchUsers.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.meta = action.payload.meta;
        state.items = action.payload.append ? [...state.items, ...action.payload.items] : action.payload.items;
      })
      .addCase(fetchUsers.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload?.message || 'Failed to load users';
      });
  },
});

export default userManagementSlice.reducer;
