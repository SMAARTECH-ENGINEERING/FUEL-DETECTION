import { useCallback, useEffect, useState } from 'react';
import { useSnackbar } from 'notistack';
import notificationService from '@/services/notificationService';
import { notifyNotificationsChanged, onNotificationsChanged } from '@/utils/notificationSync';
import useAuth from './useAuth';
import useSocket from './useSocket';

const SEVERITY_TO_VARIANT = { high: 'error', medium: 'warning', low: 'info' };
const RECENT_LIMIT = 8;

/**
 * Powers the header notification bell: recent in-app notifications + unread
 * count, kept live via the /notifications Socket.IO namespace (real backend
 * push, server/src/sockets/notifications.namespace.js) so the badge and a
 * toast update the instant a new alert fires, on whatever page the user is on.
 *
 * Only the `in_app` channel is fetched - the backend fans out every alert to
 * both `email` and `in_app` as separate notification records, so including
 * `email` here would show every alert twice.
 */
const useNotifications = () => {
  const { isAuthenticated } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  const socket = useSocket('/notifications', { enabled: isAuthenticated });

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [listRes, countRes] = await Promise.all([
        notificationService.list({ channel: 'in_app', limit: RECENT_LIMIT }),
        notificationService.getUnreadCount(),
      ]);
      setNotifications(listRes.data);
      setUnreadCount(countRes.data.unreadCount);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) refresh();
  }, [isAuthenticated, refresh]);

  // Picks up read/unread changes made elsewhere - e.g. the full
  // /notifications history page, which has its own paginated list and
  // can't just share this hook's RECENT_LIMIT-capped state.
  useEffect(() => onNotificationsChanged(refresh), [refresh]);

  useEffect(() => {
    if (!socket) return undefined;

    const handleNew = ({ notification, alert }) => {
      setNotifications((prev) => [{ ...notification, alert }, ...prev].slice(0, RECENT_LIMIT));
      setUnreadCount((prev) => prev + 1);
      enqueueSnackbar(alert.title, { variant: SEVERITY_TO_VARIANT[alert.severity] || 'info' });
    };

    socket.on('notification:new', handleNew);
    return () => socket.off('notification:new', handleNew);
  }, [socket, enqueueSnackbar]);

  const markAsRead = useCallback(async (id) => {
    setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, readAt: new Date().toISOString() } : n)));
    setUnreadCount((prev) => Math.max(prev - 1, 0));
    await notificationService.markAsRead(id);
    notifyNotificationsChanged();
  }, []);

  const markAllAsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, readAt: n.readAt || new Date().toISOString() })));
    setUnreadCount(0);
    await notificationService.markAllAsRead();
    notifyNotificationsChanged();
  }, []);

  return { notifications, unreadCount, loading, markAsRead, markAllAsRead, refresh };
};

export default useNotifications;
