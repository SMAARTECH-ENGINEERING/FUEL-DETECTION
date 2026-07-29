// A device counts as "online" if its vehicle has reported telemetry within
// this window — derived from the latest reading, same state-inference
// philosophy as Trip/GeofenceEvent, not a stored heartbeat field on Device.
const DASHBOARD_ONLINE_THRESHOLD_MINUTES = 15;

const DEFAULT_TRENDS_DAYS = 7;
const MAX_TRENDS_DAYS = 90;

module.exports = { DASHBOARD_ONLINE_THRESHOLD_MINUTES, DEFAULT_TRENDS_DAYS, MAX_TRENDS_DAYS };
