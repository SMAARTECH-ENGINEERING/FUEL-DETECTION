const THEFT_ALERT_SEVERITIES = Object.freeze({
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
});

const THEFT_ALERT_SEVERITY_VALUES = Object.values(THEFT_ALERT_SEVERITIES);

const THEFT_ALERT_STATUSES = Object.freeze({
  OPEN: 'open',
  ACKNOWLEDGED: 'acknowledged',
  RESOLVED: 'resolved',
  FALSE_POSITIVE: 'false_positive',
});

const THEFT_ALERT_STATUS_VALUES = Object.values(THEFT_ALERT_STATUSES);

// A rule-based, explainable heuristic — not a black-box model (that's
// Module 20's territory). A fleet manager can see exactly why an alert got
// its severity: was the vehicle moving, and how large was the drop.
// These are the defaults; Module 21 (Settings) lets a company override them
// per-company via getEffectiveSettings.
const HIGH_SEVERITY_DROP_THRESHOLD_PERCENT = 15;
const STATIONARY_DISTANCE_THRESHOLD_KM = 0.5; // allows for GPS jitter/drift
const STATIONARY_SPEED_THRESHOLD_KMH = 3;

module.exports = {
  THEFT_ALERT_SEVERITIES,
  THEFT_ALERT_SEVERITY_VALUES,
  THEFT_ALERT_STATUSES,
  THEFT_ALERT_STATUS_VALUES,
  HIGH_SEVERITY_DROP_THRESHOLD_PERCENT,
  STATIONARY_DISTANCE_THRESHOLD_KM,
  STATIONARY_SPEED_THRESHOLD_KMH,
};
