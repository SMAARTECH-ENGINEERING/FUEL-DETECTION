// Mirrors server/src/constants/roles.js. The master spec also lists a
// "Maintenance Manager" role, but the backend does not define one yet —
// once it does, add it here and to the relevant NAV_ITEMS in navItems.js.
export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  COMPANY_ADMIN: 'company_admin',
  FLEET_MANAGER: 'fleet_manager',
  DRIVER: 'driver',
  VIEWER: 'viewer',
};

export const ALL_ROLES = Object.values(ROLES);
