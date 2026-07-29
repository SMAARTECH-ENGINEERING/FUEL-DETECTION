// Mirrors server/src/constants/fuelMonitoring.js and theftAlert.js.
export const FUEL_EVENT_TYPES = {
  REFUEL: 'refuel',
  DROP: 'drop',
};

export const FUEL_EVENT_TYPE_VALUES = Object.values(FUEL_EVENT_TYPES);

export const THEFT_ALERT_SEVERITIES = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
};

export const THEFT_ALERT_STATUSES = {
  OPEN: 'open',
  ACKNOWLEDGED: 'acknowledged',
  RESOLVED: 'resolved',
  FALSE_POSITIVE: 'false_positive',
};
