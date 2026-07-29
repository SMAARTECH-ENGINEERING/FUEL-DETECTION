export const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
export const SOCKET_URL = process.env.EXPO_PUBLIC_SOCKET_URL || 'http://localhost:5000';
export const API_TIMEOUT = Number(process.env.EXPO_PUBLIC_API_TIMEOUT) || 15000;

export const SECURE_STORE_KEYS = {
  ACCESS_TOKEN: 'fuel_detection_access_token',
  REMEMBER_ME: 'fuel_detection_remember_me',
  APP_PREFERENCES: 'fuel_detection_app_preferences',
};
