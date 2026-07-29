import { io } from 'socket.io-client';
import * as Notifications from 'expo-notifications';

import { SOCKET_URL } from '../constants/config';
import { store } from '../redux/store';
import { incrementUnreadCount, prependLiveNotification } from '../redux/slices/notificationSlice';

let socket = null;
let permissionRequested = false;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Best-effort local notification for a live socket push — NOT real remote
// push (no FCM/APNs token registration exists anywhere in this backend, see
// README). Only fires while this app process is alive with the socket
// connected; silently does nothing if permission was never granted.
async function showLocalNotification(alert) {
  if (!store.getState().settings.notificationsEnabled) return;
  try {
    if (!permissionRequested) {
      permissionRequested = true;
      const { status } = await Notifications.getPermissionsAsync();
      if (status !== 'granted') {
        await Notifications.requestPermissionsAsync();
      }
    }
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') return;

    await Notifications.scheduleNotificationAsync({
      content: { title: alert.title, body: alert.message },
      trigger: null,
    });
  } catch {
    // Local notifications are a nicety on top of the in-app list, which
    // already updated regardless — never let this break anything.
  }
}

// Persistent for the whole authenticated session (connected/disconnected
// from AppDrawerNavigator's mount/unmount) — unlike gpsSocket.js, which is
// scoped to one screen, notifications are useful no matter which screen the
// user is on.
export function connectNotificationSocket() {
  if (socket) return socket;

  socket = io(`${SOCKET_URL}/notifications`, {
    transports: ['websocket'],
    auth: (cb) => cb({ token: store.getState().auth.accessToken }),
  });

  socket.on('notification:new', ({ notification, alert }) => {
    store.dispatch(incrementUnreadCount());
    store.dispatch(prependLiveNotification({ ...notification, alert }));
    showLocalNotification(alert);
  });

  return socket;
}

export function disconnectNotificationSocket() {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
}
