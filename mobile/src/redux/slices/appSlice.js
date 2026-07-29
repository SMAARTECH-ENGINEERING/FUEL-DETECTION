import { createSlice } from '@reduxjs/toolkit';

const appSlice = createSlice({
  name: 'app',
  initialState: {
    isBootstrapped: false,
  },
  reducers: {
    setBootstrapped(state, action) {
      state.isBootstrapped = action.payload;
    },
  },
});

export const { setBootstrapped } = appSlice.actions;
export default appSlice.reducer;
