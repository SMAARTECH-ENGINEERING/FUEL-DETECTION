// Mirrors server/src/validators/device.validator.js.
const imeiPattern = /^\d{15}$/;

export const DEVICE_TYPE_RULES = {
  required: 'Device type is required',
};

export const SERIAL_NUMBER_RULES = {
  required: 'Serial number is required',
  minLength: { value: 2, message: 'Too short' },
  maxLength: { value: 50, message: 'Too long' },
};

export const IMEI_RULES = {
  validate: (value) => !value || imeiPattern.test(value) || 'IMEI must be exactly 15 digits',
};

export const SIM_NUMBER_RULES = {
  maxLength: { value: 30, message: 'Too long' },
};

export const MANUFACTURER_RULES = {
  maxLength: { value: 100, message: 'Too long' },
};

export const MODEL_RULES = {
  maxLength: { value: 100, message: 'Too long' },
};

export const FIRMWARE_VERSION_RULES = {
  maxLength: { value: 30, message: 'Too long' },
};
