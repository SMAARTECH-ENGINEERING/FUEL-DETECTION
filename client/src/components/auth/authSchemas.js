import * as yup from 'yup';

// Mirrors server/src/validators/auth.validator.js's passwordRule exactly.
const passwordRule = yup
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be at most 128 characters')
  .matches(/^(?=.*[A-Za-z])(?=.*\d).+$/, 'Password must contain at least one letter and one number')
  .required('Password is required');

export const loginSchema = yup.object({
  email: yup.string().trim().email('Enter a valid email address').required('Email is required'),
  password: yup.string().required('Password is required'),
});

export const registerSchema = yup.object({
  name: yup.string().trim().min(2, 'Name must be at least 2 characters').max(100).required('Full name is required'),
  email: yup.string().trim().email('Enter a valid email address').required('Email is required'),
  password: passwordRule,
  phone: yup.string().trim().max(20, 'Phone number is too long').nullable().notRequired(),
});

export const forgotPasswordSchema = yup.object({
  email: yup.string().trim().email('Enter a valid email address').required('Email is required'),
});

export const resetPasswordSchema = yup.object({
  password: passwordRule,
  confirmPassword: yup
    .string()
    .oneOf([yup.ref('password')], 'Passwords must match')
    .required('Please confirm your password'),
});

export const changePasswordSchema = yup.object({
  currentPassword: yup.string().required('Current password is required'),
  newPassword: passwordRule.notOneOf(
    [yup.ref('currentPassword')],
    'New password must be different from the current password'
  ),
});
