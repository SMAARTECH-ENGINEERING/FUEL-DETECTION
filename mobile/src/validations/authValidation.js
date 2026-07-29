export const EMAIL_RULES = {
  required: 'Email is required',
  pattern: {
    value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    message: 'Enter a valid email address',
  },
};

// Mirrors server/src/validators/auth.validator.js's passwordRule — used
// wherever a NEW password is set (reset/change password). Login only
// requires a non-empty string since existing users may predate this rule.
export const NEW_PASSWORD_RULES = {
  required: 'Password is required',
  minLength: { value: 8, message: 'Password must be at least 8 characters' },
  maxLength: { value: 128, message: 'Password must be at most 128 characters' },
  pattern: {
    value: /^(?=.*[A-Za-z])(?=.*\d).+$/,
    message: 'Password must contain at least one letter and one number',
  },
};

export const LOGIN_PASSWORD_RULES = {
  required: 'Password is required',
};
