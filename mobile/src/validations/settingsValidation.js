// Mirrors server/src/models/settings.model.js's min/max bounds.
export const FUEL_EVENT_THRESHOLD_RULES = {
  required: 'Required',
  min: { value: 1, message: 'Must be at least 1' },
  max: { value: 50, message: 'Must be at most 50' },
};

export const THEFT_SEVERITY_THRESHOLD_RULES = {
  required: 'Required',
  min: { value: 1, message: 'Must be at least 1' },
  max: { value: 100, message: 'Must be at most 100' },
};

export const STATIONARY_DISTANCE_RULES = {
  required: 'Required',
  min: { value: 0, message: 'Cannot be negative' },
  max: { value: 10, message: 'Must be at most 10' },
};

export const STATIONARY_SPEED_RULES = {
  required: 'Required',
  min: { value: 0, message: 'Cannot be negative' },
  max: { value: 50, message: 'Must be at most 50' },
};

export const TIMEZONE_RULES = {
  required: 'Timezone is required',
};
