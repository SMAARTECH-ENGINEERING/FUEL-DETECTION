// Mirrors server/src/validators/vehicle.validator.js.
const currentYear = new Date().getFullYear();
const vinPattern = /^[A-HJ-NPR-Z0-9]{17}$/;

export const REGISTRATION_NUMBER_RULES = {
  required: 'Registration number is required',
  minLength: { value: 2, message: 'Too short' },
  maxLength: { value: 20, message: 'Too long' },
};

export const VIN_RULES = {
  validate: (value) => !value || vinPattern.test(value) || 'Enter a valid 17-character VIN',
};

export const MAKE_RULES = {
  required: 'Make is required',
  maxLength: { value: 50, message: 'Too long' },
};

export const MODEL_RULES = {
  required: 'Model is required',
  maxLength: { value: 50, message: 'Too long' },
};

export const YEAR_RULES = {
  required: 'Year is required',
  min: { value: 1980, message: `Year must be 1980 or later` },
  max: { value: currentYear + 1, message: `Year must be ${currentYear + 1} or earlier` },
};

export const FUEL_TYPE_RULES = {
  required: 'Fuel type is required',
};

export const FUEL_TANK_CAPACITY_RULES = {
  required: 'Fuel tank capacity is required',
  min: { value: 0.01, message: 'Must be greater than 0' },
};

export const ODOMETER_RULES = {
  min: { value: 0, message: 'Cannot be negative' },
};
