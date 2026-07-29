import { configureStore } from '@reduxjs/toolkit';
import themeReducer from './slices/themeSlice';
import authReducer from './slices/authSlice';
import layoutReducer from './slices/layoutSlice';

export const store = configureStore({
  reducer: {
    theme: themeReducer,
    auth: authReducer,
    layout: layoutReducer,
  },
});
