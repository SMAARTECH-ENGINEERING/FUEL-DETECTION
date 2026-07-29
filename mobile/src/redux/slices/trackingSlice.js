import { createSlice } from '@reduxjs/toolkit';

const trackingSlice = createSlice({
  name: 'tracking',
  initialState: {
    // Keyed by vehicle id: { location: {lat,lng}, speed, heading, timestamp }
    locationsByVehicle: {},
    socketStatus: 'disconnected', // disconnected | connecting | connected | error
    socketError: null,
  },
  reducers: {
    setInitialLocations(state, action) {
      const map = {};
      action.payload.forEach((record) => {
        map[record.vehicle] = record;
      });
      state.locationsByVehicle = map;
    },
    upsertLocation(state, action) {
      const record = action.payload;
      state.locationsByVehicle[record.vehicle] = record;
    },
    setSocketStatus(state, action) {
      state.socketStatus = action.payload;
      if (action.payload !== 'error') state.socketError = null;
    },
    setSocketError(state, action) {
      state.socketStatus = 'error';
      state.socketError = action.payload;
    },
    clearTracking(state) {
      state.locationsByVehicle = {};
      state.socketStatus = 'disconnected';
      state.socketError = null;
    },
  },
});

export const { setInitialLocations, upsertLocation, setSocketStatus, setSocketError, clearTracking } =
  trackingSlice.actions;
export default trackingSlice.reducer;
