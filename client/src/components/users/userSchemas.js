import * as yup from 'yup';
import { ROLES } from '@/constants/roles';

// Mirrors server/src/validators/user.validator.js's MANAGEABLE_ROLES exactly -
// company_admin/super_admin are never created or edited through this UI.
export const MANAGEABLE_ROLES = [ROLES.FLEET_MANAGER, ROLES.DRIVER, ROLES.VIEWER];

export const inviteUserSchema = yup.object({
  name: yup.string().trim().min(2, 'Name must be at least 2 characters').max(100).required('Name is required'),
  email: yup.string().trim().email('Enter a valid email address').required('Email is required'),
  role: yup.string().oneOf(MANAGEABLE_ROLES, 'Select a role').required('Role is required'),
  phone: yup.string().trim().max(20, 'Phone number is too long').nullable().notRequired(),
});

// Admin editing someone else: name/phone/role/isActive (server/src/services/user.service.js's ADMIN_EDITABLE_FIELDS).
export const editUserSchema = yup.object({
  name: yup.string().trim().min(2, 'Name must be at least 2 characters').max(100).required('Name is required'),
  phone: yup.string().trim().max(20, 'Phone number is too long').nullable().notRequired(),
  role: yup.string().oneOf(MANAGEABLE_ROLES, 'Select a role').required('Role is required'),
  isActive: yup.boolean().required(),
});

// Editing your own row from this table: name/phone only (server's SELF_EDITABLE_FIELDS) - no role/status control.
export const editSelfSchema = yup.object({
  name: yup.string().trim().min(2, 'Name must be at least 2 characters').max(100).required('Name is required'),
  phone: yup.string().trim().max(20, 'Phone number is too long').nullable().notRequired(),
});
