// Mirrors server/src/validators/driver.validator.js.
export const LICENSE_NUMBER_RULES = {
  required: 'License number is required',
  minLength: { value: 2, message: 'Too short' },
  maxLength: { value: 50, message: 'Too long' },
};

export const LICENSE_CLASS_RULES = {
  maxLength: { value: 20, message: 'Too long' },
};

export const PHONE_RULES = {
  maxLength: { value: 20, message: 'Phone number is too long' },
};
