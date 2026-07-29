// Only two real channels exist because only two are actually available:
// Nodemailer (email, configured since Module 2) and Socket.IO (in-app,
// reusing Module 10's real-time infrastructure). SMS/push aren't stubbed in
// here — no provider (Twilio, FCM, ...) was ever configured or requested,
// and inventing one would be designing for infrastructure that doesn't exist.
const NOTIFICATION_CHANNELS = Object.freeze({
  EMAIL: 'email',
  IN_APP: 'in_app',
});

const NOTIFICATION_CHANNEL_VALUES = Object.values(NOTIFICATION_CHANNELS);

const NOTIFICATION_STATUSES = Object.freeze({
  PENDING: 'pending',
  SENT: 'sent',
  FAILED: 'failed',
});

const NOTIFICATION_STATUS_VALUES = Object.values(NOTIFICATION_STATUSES);

module.exports = {
  NOTIFICATION_CHANNELS,
  NOTIFICATION_CHANNEL_VALUES,
  NOTIFICATION_STATUSES,
  NOTIFICATION_STATUS_VALUES,
};
