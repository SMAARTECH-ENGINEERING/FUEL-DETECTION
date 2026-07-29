const PREDICTION_METHODS = Object.freeze({
  LINEAR_REGRESSION: 'linear_regression',
  MOVING_AVERAGE: 'moving_average',
  WEIGHTED_SCORE: 'weighted_score',
  INSUFFICIENT_DATA: 'insufficient_data',
});

// Fuel forecast: how far back to look for daily consumption history, the
// minimum distinct days of data required to fit a trend line (below this,
// a "trend" is just noise), and the default/max forward-projection horizon.
const FUEL_HISTORY_WINDOW_DAYS = 30;
const FUEL_FORECAST_MIN_DATA_POINTS = 3;
const DEFAULT_FUEL_FORECAST_DAYS = 30;
const MAX_FUEL_FORECAST_DAYS = 180;

// Maintenance ETA: how far back to look at completed trips to compute a
// vehicle's average daily distance.
const TRIP_HISTORY_WINDOW_DAYS = 30;

// Theft risk: trailing window for scoring, per-severity weights, and the
// score cutoffs that bucket a weighted total into low/medium/high.
const THEFT_RISK_WINDOW_DAYS = 90;
const THEFT_RISK_SEVERITY_WEIGHTS = Object.freeze({ low: 1, medium: 2, high: 4 });
const THEFT_RISK_THRESHOLDS = Object.freeze({ MEDIUM: 4, HIGH: 10 });

module.exports = {
  PREDICTION_METHODS,
  FUEL_HISTORY_WINDOW_DAYS,
  FUEL_FORECAST_MIN_DATA_POINTS,
  DEFAULT_FUEL_FORECAST_DAYS,
  MAX_FUEL_FORECAST_DAYS,
  TRIP_HISTORY_WINDOW_DAYS,
  THEFT_RISK_WINDOW_DAYS,
  THEFT_RISK_SEVERITY_WEIGHTS,
  THEFT_RISK_THRESHOLDS,
};
