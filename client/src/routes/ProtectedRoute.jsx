import { Navigate, Outlet, useLocation } from 'react-router-dom';
import useAuth from '@/hooks/useAuth';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import ForbiddenPage from '@/pages/errors/ForbiddenPage';

/**
 * Gates protected routes on session state. Pass `roles` to additionally
 * restrict a route to specific user roles (e.g. `roles={[ROLES.SUPER_ADMIN]}`),
 * or `permission` to gate on a resolved permission string (e.g. `vehicle:read`)
 * - the same check the sidebar uses to decide whether to show the link at
 * all, so a hidden nav item is also a blocked direct URL, not just a hidden link.
 */
const ProtectedRoute = ({ roles, permission }) => {
  const { isAuthenticated, isBootstrapping, user, hasPermission } = useAuth();
  const location = useLocation();

  if (isBootstrapping) {
    return <LoadingSpinner fullScreen label="Restoring your session..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  const roleAllowed = !roles || roles.length === 0 || roles.includes(user.role);
  const permissionAllowed = hasPermission(permission);

  if (!roleAllowed || !permissionAllowed) {
    return <ForbiddenPage />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
