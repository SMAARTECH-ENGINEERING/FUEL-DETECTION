// Mirrors server/src/validators/company.validator.js.
export const COMPANY_NAME_RULES = {
  required: 'Company name is required',
  minLength: { value: 2, message: 'Too short' },
  maxLength: { value: 150, message: 'Too long' },
};

export const COMPANY_EMAIL_RULES = {
  required: 'Company email is required',
  pattern: {
    value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    message: 'Enter a valid email address',
  },
};

export const COMPANY_PHONE_RULES = {
  maxLength: { value: 20, message: 'Too long' },
};

export const REGISTRATION_NUMBER_RULES = {
  maxLength: { value: 50, message: 'Too long' },
};

export const INDUSTRY_RULES = {
  maxLength: { value: 100, message: 'Too long' },
};
