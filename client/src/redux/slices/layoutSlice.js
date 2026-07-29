import { createSlice } from '@reduxjs/toolkit';

const getInitialCollapsed = () => localStorage.getItem('sidebarCollapsed') === 'true';

const initialState = {
  sidebarOpen: false, // mobile overlay drawer - never persisted, always starts closed
  sidebarCollapsed: getInitialCollapsed(), // desktop mini-rail
};

const layoutSlice = createSlice({
  name: 'layout',
  initialState,
  reducers: {
    openSidebar: (state) => {
      state.sidebarOpen = true;
    },
    closeSidebar: (state) => {
      state.sidebarOpen = false;
    },
    toggleSidebarOpen: (state) => {
      state.sidebarOpen = !state.sidebarOpen;
    },
    toggleSidebarCollapsed: (state) => {
      state.sidebarCollapsed = !state.sidebarCollapsed;
      localStorage.setItem('sidebarCollapsed', String(state.sidebarCollapsed));
    },
  },
});

export const { openSidebar, closeSidebar, toggleSidebarOpen, toggleSidebarCollapsed } = layoutSlice.actions;

export default layoutSlice.reducer;
