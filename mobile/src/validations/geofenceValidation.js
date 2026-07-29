// Mirrors server/src/validators/geofence.validator.js.
export const NAME_RULES = {
  required: 'Name is required',
  minLength: { value: 2, message: 'Too short' },
  maxLength: { value: 100, message: 'Too long' },
};
