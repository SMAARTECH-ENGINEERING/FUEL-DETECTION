import { io } from 'socket.io-client';

import { SOCKET_URL } from '../constants/config';
import { store } from '../redux/store';
import { setSocketError, setSocketStatus, upsertLocation } from '../redux/slices/trackingSlice';

let socket = null;

// Scoped to the Live Tracking screen's lifecycle (connect on focus,
// disconnect on blur/unmount via TrackingScreen's useFocusEffect) rather
// than app-wide — live GPS push isn't needed while the user is on any other
// screen, and holding it open elsewhere would just burn battery/data.
export function connectGpsSocket({ companyId } = {}) {
  if (socket) return socket;

  store.dispatch(setSocketStatus('connecting'));

  socket = io(`${SOCKET_URL}/gps`, {
    transports: ['websocket'],
    // Function form so the freshest token is read at (re)connect time
    // rather than captured once — matters across reconnects/token refreshes.
    auth: (cb) => cb({ token: store.getState().auth.accessToken }),
    query: companyId ? { company: companyId } : {},
  });

  socket.on('connect', () => {
    store.dispatch(setSocketStatus('connected'));
  });

  socket.on('vehicle:location', (record) => {
    store.dispatch(upsertLocation(record));
  });

  socket.on('connect_error', (err) => {
    store.dispatch(setSocketError(err.message || 'Live updates disconnected'));
  });

  socket.on('disconnect', () => {
    store.dispatch(setSocketStatus('disconnected'));
  });

  return socket;
}

export function disconnectGpsSocket() {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
  store.dispatch(setSocketStatus('disconnected'));
}
