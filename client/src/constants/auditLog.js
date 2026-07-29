/** Mirrors server/src/constants/auditLog.js. */
export const AUDIT_ACTIONS = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LOGIN: 'login',
  LOGIN_FAILED: 'login_failed',
  REGISTER: 'register',
  LOGOUT: 'logout',
};

export const AUDIT_ACTION_VALUES = Object.values(AUDIT_ACTIONS);

export const AUDIT_ACTION_LABELS = {
  [AUDIT_ACTIONS.CREATE]: 'Create',
  [AUDIT_ACTIONS.UPDATE]: 'Update',
  [AUDIT_ACTIONS.DELETE]: 'Delete',
  [AUDIT_ACTIONS.LOGIN]: 'Login',
  [AUDIT_ACTIONS.LOGIN_FAILED]: 'Login failed',
  [AUDIT_ACTIONS.REGISTER]: 'Register',
  [AUDIT_ACTIONS.LOGOUT]: 'Logout',
};

export const AUDIT_ACTION_COLORS = {
  [AUDIT_ACTIONS.CREATE]: 'success',
  [AUDIT_ACTIONS.UPDATE]: 'info',
  [AUDIT_ACTIONS.DELETE]: 'error',
  [AUDIT_ACTIONS.LOGIN]: 'success',
  [AUDIT_ACTIONS.LOGIN_FAILED]: 'error',
  [AUDIT_ACTIONS.REGISTER]: 'success',
  [AUDIT_ACTIONS.LOGOUT]: 'default',
};
