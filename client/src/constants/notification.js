/** Mirrors server/src/constants/notification.js. */
export const NOTIFICATION_CHANNELS = {
  EMAIL: 'email',
  IN_APP: 'in_app',
};

export const NOTIFICATION_CHANNEL_VALUES = Object.values(NOTIFICATION_CHANNELS);

export const NOTIFICATION_CHANNEL_LABELS = {
  [NOTIFICATION_CHANNELS.EMAIL]: 'Email',
  [NOTIFICATION_CHANNELS.IN_APP]: 'In-app',
};

export const NOTIFICATION_STATUSES = {
  PENDING: 'pending',
  SENT: 'sent',
  FAILED: 'failed',
};

export const NOTIFICATION_STATUS_VALUES = Object.values(NOTIFICATION_STATUSES);

export const NOTIFICATION_STATUS_LABELS = {
  [NOTIFICATION_STATUSES.PENDING]: 'Pending',
  [NOTIFICATION_STATUSES.SENT]: 'Sent',
  [NOTIFICATION_STATUSES.FAILED]: 'Failed',
};

export const NOTIFICATION_STATUS_COLORS = {
  [NOTIFICATION_STATUSES.PENDING]: 'default',
  [NOTIFICATION_STATUSES.SENT]: 'success',
  [NOTIFICATION_STATUSES.FAILED]: 'error',
};
