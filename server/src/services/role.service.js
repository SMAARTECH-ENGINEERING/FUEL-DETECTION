const { ROLE_VALUES } = require('../constants/roles');
const { ROLE_PERMISSIONS } = require('../constants/rolePermissions');

const getAllRoles = () =>
  ROLE_VALUES.map((role) => ({ role, permissions: ROLE_PERMISSIONS[role] }));

const getPermissionsForRole = (role) => ({
  role,
  permissions: ROLE_PERMISSIONS[role] || [],
});

module.exports = { getAllRoles, getPermissionsForRole };
