const AUDIT_ACTIONS = Object.freeze({
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LOGIN: 'login',
  LOGIN_FAILED: 'login_failed',
  REGISTER: 'register',
  LOGOUT: 'logout',
});

const AUDIT_ACTION_VALUES = Object.values(AUDIT_ACTIONS);

const METHOD_TO_ACTION = Object.freeze({
  POST: AUDIT_ACTIONS.CREATE,
  PUT: AUDIT_ACTIONS.UPDATE,
  PATCH: AUDIT_ACTIONS.UPDATE,
  DELETE: AUDIT_ACTIONS.DELETE,
});

// Excluded from the generic mutation-audit middleware: /auth/* gets its own
// purpose-built hooks (login/register/logout, with richer semantics than a
// generic "POST happened"), and /telemetry is high-volume machine-generated
// ingestion, not a user business action.
const AUDIT_EXCLUDED_PATH_PREFIXES = ['/auth', '/telemetry'];

const SENSITIVE_BODY_FIELDS = [
  'password',
  'currentPassword',
  'newPassword',
  'confirmPassword',
  'refreshToken',
  'accessToken',
  'apiKey',
  'token',
];

const REDACTED_VALUE = '[REDACTED]';

module.exports = {
  AUDIT_ACTIONS,
  AUDIT_ACTION_VALUES,
  METHOD_TO_ACTION,
  AUDIT_EXCLUDED_PATH_PREFIXES,
  SENSITIVE_BODY_FIELDS,
  REDACTED_VALUE,
};
