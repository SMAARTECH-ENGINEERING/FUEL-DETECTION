import { ROLES } from '../constants/roles';

// Mirrors server/src/validators/user.validator.js's MANAGEABLE_ROLES —
// admin accounts (company_admin/super_admin) can never be created or
// role-assigned through this screen, only via company registration.
export const MANAGEABLE_ROLES = [ROLES.FLEET_MANAGER, ROLES.DRIVER, ROLES.VIEWER];

export const NAME_RULES = {
  required: 'Name is required',
  minLength: { value: 2, message: 'Name must be at least 2 characters' },
  maxLength: { value: 100, message: 'Name must be at most 100 characters' },
};

export const EMAIL_RULES = {
  required: 'Email is required',
  pattern: {
    value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    message: 'Enter a valid email address',
  },
};

export const PHONE_RULES = {
  maxLength: { value: 20, message: 'Phone number is too long' },
};

export const ROLE_RULES = {
  required: 'Role is required',
};
