const { ROLES } = require('./roles');
const { RESOURCES, ACTIONS, perm, WILDCARD } = require('./permissions');

const manage = (resource) => perm(resource, ACTIONS.MANAGE);
const read = (resource) => perm(resource, ACTIONS.READ);

const ROLE_PERMISSIONS = Object.freeze({
  [ROLES.SUPER_ADMIN]: [WILDCARD],

  [ROLES.COMPANY_ADMIN]: [
    read(RESOURCES.COMPANY),
    perm(RESOURCES.COMPANY, ACTIONS.UPDATE),
    manage(RESOURCES.USER),
    manage(RESOURCES.DRIVER),
    manage(RESOURCES.VEHICLE),
    manage(RESOURCES.DEVICE),
    read(RESOURCES.TELEMETRY),
    read(RESOURCES.GPS),
    manage(RESOURCES.FUEL),
    manage(RESOURCES.THEFT_ALERT),
    manage(RESOURCES.TRIP),
    manage(RESOURCES.ALERT),
    manage(RESOURCES.NOTIFICATION),
    manage(RESOURCES.GEOFENCE),
    manage(RESOURCES.MAINTENANCE),
    read(RESOURCES.REPORT),
    read(RESOURCES.DASHBOARD),
    read(RESOURCES.PREDICTION),
    manage(RESOURCES.SETTING),
    read(RESOURCES.AUDIT_LOG),
    manage(RESOURCES.SUBSCRIPTION),
  ],

  [ROLES.FLEET_MANAGER]: [
    read(RESOURCES.COMPANY),
    read(RESOURCES.USER),
    manage(RESOURCES.DRIVER),
    manage(RESOURCES.VEHICLE),
    read(RESOURCES.DEVICE),
    read(RESOURCES.TELEMETRY),
    read(RESOURCES.GPS),
    read(RESOURCES.FUEL),
    // Upgraded from read(...) to manage(...): Module 12 revealed that
    // triaging theft alerts (acknowledge/resolve) is exactly the kind of
    // day-to-day operational action fleet_manager already handles for
    // trips/maintenance/geofences — read-only was a Module 3 oversight,
    // corrected here with the same justification as company_admin's
    // company:create addition back in Module 4.
    manage(RESOURCES.THEFT_ALERT),
    manage(RESOURCES.TRIP),
    // Upgraded from read(...) to manage(...) in Module 14: same reasoning
    // as the theftAlert upgrade above — clearing/dismissing the alert
    // inbox is the same kind of day-to-day action, not an admin-only one.
    manage(RESOURCES.ALERT),
    read(RESOURCES.NOTIFICATION),
    manage(RESOURCES.GEOFENCE),
    manage(RESOURCES.MAINTENANCE),
    read(RESOURCES.REPORT),
    read(RESOURCES.DASHBOARD),
    read(RESOURCES.PREDICTION),
  ],

  [ROLES.DRIVER]: [
    perm(RESOURCES.USER, ACTIONS.UPDATE), // own profile only — enforced at service layer, not here
    read(RESOURCES.VEHICLE),
    read(RESOURCES.TRIP),
    read(RESOURCES.ALERT),
    read(RESOURCES.NOTIFICATION),
  ],

  [ROLES.VIEWER]: [
    read(RESOURCES.DASHBOARD),
    read(RESOURCES.REPORT),
    read(RESOURCES.TELEMETRY),
    read(RESOURCES.GPS),
    read(RESOURCES.FUEL),
    read(RESOURCES.THEFT_ALERT),
    // Added in Module 13: this role's whole purpose is read-only fleet
    // visibility, and trip history is squarely within that — omitting it
    // was a Module 3 oversight, not a deliberate restriction (same
    // justification pattern as the fleet_manager theftAlert correction).
    read(RESOURCES.TRIP),
    // Added in Module 14, same reasoning: the generic alert inbox is
    // exactly the kind of fleet visibility this role exists for.
    read(RESOURCES.ALERT),
    // Added in Module 16, same recurring pattern: geofence zones are
    // exactly the kind of fleet-visibility data this role exists to see.
    read(RESOURCES.GEOFENCE),
    // Added in Module 17, same recurring pattern: upcoming/overdue
    // maintenance is fleet-visibility data this role exists to see.
    read(RESOURCES.MAINTENANCE),
    // Added in Module 20, same recurring pattern: forecasts/risk scores are
    // read-only fleet-visibility data this role exists to see.
    read(RESOURCES.PREDICTION),
  ],
});

/**
 * Resolves whether a role satisfies a required permission, honoring the
 * global wildcard and the per-resource "manage" wildcard.
 */
const hasPermission = (role, requiredPermission) => {
  const granted = ROLE_PERMISSIONS[role] || [];
  if (granted.includes(WILDCARD)) return true;
  if (granted.includes(requiredPermission)) return true;

  const [resource] = requiredPermission.split(':');
  return granted.includes(manage(resource));
};

module.exports = { ROLE_PERMISSIONS, hasPermission };
