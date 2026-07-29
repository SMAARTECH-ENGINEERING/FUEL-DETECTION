const NOTIFICATIONS_CHANGED_EVENT = 'notifications:changed';

/**
 * The header bell (useNotifications) and the full /notifications history
 * page each keep their own local read/unread state - there's no shared
 * store between them. Call this after any mark-as-read action so whichever
 * of them isn't the one that just acted still finds out and refreshes its
 * badge/list, instead of going stale until its next unrelated re-fetch.
 */
export const notifyNotificationsChanged = () => {
  window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT));
};

export const onNotificationsChanged = (handler) => {
  window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, handler);
  return () => window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, handler);
};
