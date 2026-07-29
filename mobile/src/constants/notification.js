// Mirrors server/src/constants/notification.js. Only email and in_app exist
// — the backend has no push provider (FCM/APNs) configured or requested, so
// there's no "push" channel to filter by. See README "Known items".
export const NOTIFICATION_CHANNELS = {
  EMAIL: 'email',
  IN_APP: 'in_app',
};

export const NOTIFICATION_CHANNEL_VALUES = Object.values(NOTIFICATION_CHANNELS);

export const NOTIFICATION_STATUSES = {
  PENDING: 'pending',
  SENT: 'sent',
  FAILED: 'failed',
};

export const NOTIFICATION_STATUS_VALUES = Object.values(NOTIFICATION_STATUSES);
