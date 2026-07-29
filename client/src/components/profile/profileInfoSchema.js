import * as yup from 'yup';

// Mirrors the SELF_EDITABLE_FIELDS subset of server/src/validators/user.validator.js's update schema.
export const profileInfoSchema = yup.object({
  name: yup.string().trim().min(2, 'Name must be at least 2 characters').max(100).required('Name is required'),
  phone: yup.string().trim().max(20, 'Phone number is too long').nullable().notRequired(),
});
