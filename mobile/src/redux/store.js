import { configureStore } from '@reduxjs/toolkit';
import appReducer from './slices/appSlice';
import authReducer from './slices/authSlice';
import companyContextReducer from './slices/companyContextSlice';
import dashboardReducer from './slices/dashboardSlice';
import userManagementReducer from './slices/userManagementSlice';
import vehicleReducer from './slices/vehicleSlice';
import driverReducer from './slices/driverSlice';
import deviceReducer from './slices/deviceSlice';
import trackingReducer from './slices/trackingSlice';
import tripReducer from './slices/tripSlice';
import alertReducer from './slices/alertSlice';
import geofenceReducer from './slices/geofenceSlice';
import notificationReducer from './slices/notificationSlice';
import settingsReducer from './slices/settingsSlice';

export const store = configureStore({
  reducer: {
    app: appReducer,
    auth: authReducer,
    companyContext: companyContextReducer,
    dashboard: dashboardReducer,
    userManagement: userManagementReducer,
    vehicles: vehicleReducer,
    drivers: driverReducer,
    devices: deviceReducer,
    tracking: trackingReducer,
    trips: tripReducer,
    alerts: alertReducer,
    geofences: geofenceReducer,
    notifications: notificationReducer,
    settings: settingsReducer,
  },
});
