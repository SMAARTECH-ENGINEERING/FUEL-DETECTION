import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import * as notificationApi from '../../api/notificationApi';

// List-only convention (like vehicleSlice etc.), plus a lightweight
// unreadCount for the drawer badge — kept live by notificationSocket.js's
// socket events rather than re-polling the count endpoint constantly.
export const fetchNotifications = createAsyncThunk(
  'notifications/fetch',
  async ({ params, append = false }, { rejectWithValue }) => {
    try {
      const { data, meta } = await notificationApi.listNotifications(params);
      return { items: data, meta, append };
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);

export const fetchUnreadCount = createAsyncThunk('notifications/fetchUnreadCount', async () => {
  return notificationApi.getUnreadCount();
});

const notificationSlice = createSlice({
  name: 'notifications',
  initialState: {
    items: [],
    meta: null,
    status: 'idle', // idle | loading | loadingMore | refreshing | succeeded | failed
    error: null,
    unreadCount: 0,
  },
  reducers: {
    incrementUnreadCount(state) {
      state.unreadCount += 1;
    },
    prependLiveNotification(state, action) {
      // Only splice into the visible list if it's already loaded (page 1
      // present) — otherwise leave it for the next real fetch.
      if (state.items.length > 0) {
        state.items = [action.payload, ...state.items];
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotifications.pending, (state, action) => {
        if (action.meta.arg.append) {
          state.status = 'loadingMore';
        } else if (state.items.length > 0) {
          state.status = 'refreshing';
        } else {
          state.status = 'loading';
        }
        state.error = null;
      })
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.meta = action.payload.meta;
        state.items = action.payload.append ? [...state.items, ...action.payload.items] : action.payload.items;
      })
      .addCase(fetchNotifications.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload?.message || 'Failed to load notifications';
      })
      .addCase(fetchUnreadCount.fulfilled, (state, action) => {
        state.unreadCount = action.payload;
      });
  },
});

export const { incrementUnreadCount, prependLiveNotification } = notificationSlice.actions;
export default notificationSlice.reducer;
