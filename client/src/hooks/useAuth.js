import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  login as loginThunk,
  registerAccount,
  logout as logoutThunk,
  selectAuth,
  selectIsAuthenticated,
  selectIsBootstrapping,
} from '@/redux/slices/authSlice';

/** Thin wrapper around the auth slice - the single entry point feature modules use for session/role checks. */
const useAuth = () => {
  const dispatch = useDispatch();
  const { user, permissions, status } = useSelector(selectAuth);
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const isBootstrapping = useSelector(selectIsBootstrapping);

  const hasRole = useCallback((...roles) => !!user && roles.includes(user.role), [user]);

  // Mirrors server/src/constants/rolePermissions.js's hasPermission exactly:
  // the super_admin wildcard ('*') grants everything, and holding
  // `resource:manage` satisfies any `resource:<anything>` check for that
  // same resource. Without this, e.g. a super_admin (wildcard-only) or a
  // company_admin (manage-only) would fail every `resource:read` gate.
  const hasPermission = useCallback(
    (permission) => {
      if (!permission) return true;
      if (permissions.includes('*')) return true;
      if (permissions.includes(permission)) return true;
      const [resource] = permission.split(':');
      return permissions.includes(`${resource}:manage`);
    },
    [permissions]
  );

  return {
    user,
    permissions,
    status,
    isAuthenticated,
    isBootstrapping,
    hasRole,
    hasPermission,
    login: (payload) => dispatch(loginThunk(payload)).unwrap(),
    register: (payload) => dispatch(registerAccount(payload)).unwrap(),
    logout: () => dispatch(logoutThunk()),
  };
};

export default useAuth;
