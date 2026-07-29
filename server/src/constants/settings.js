const { FUEL_EVENT_THRESHOLD_PERCENT } = require('./fuelMonitoring');
const {
  HIGH_SEVERITY_DROP_THRESHOLD_PERCENT,
  STATIONARY_DISTANCE_THRESHOLD_KM,
  STATIONARY_SPEED_THRESHOLD_KMH,
} = require('./theftAlert');

const DEFAULT_TIMEZONE = 'UTC';

// The existing Module 11/12 constants become the *default* a company gets
// until it overrides them via Settings — one source of truth, not two
// copies of the same numbers drifting apart.
const DEFAULT_SETTINGS = Object.freeze({
  fuelEventThresholdPercent: FUEL_EVENT_THRESHOLD_PERCENT,
  theftHighSeverityDropPercent: HIGH_SEVERITY_DROP_THRESHOLD_PERCENT,
  theftStationaryDistanceKm: STATIONARY_DISTANCE_THRESHOLD_KM,
  theftStationarySpeedKmh: STATIONARY_SPEED_THRESHOLD_KMH,
  timezone: DEFAULT_TIMEZONE,
});

module.exports = { DEFAULT_SETTINGS, DEFAULT_TIMEZONE };
