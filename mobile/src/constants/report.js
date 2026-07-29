// Mirrors the 6 real report endpoints in server/src/routes/report.routes.js.
// The master spec also mentions "Driver Reports" / "Vehicle Reports" as
// separate categories — neither exists as its own endpoint; per-vehicle
// breakdowns are embedded inside 5 of these 6 instead, and there's no
// driver-specific report anywhere in this backend.
export const REPORT_TYPES = [
  { key: 'fleetSummary', label: 'Fleet Summary', icon: 'view-dashboard-outline', path: '/reports/fleet-summary' },
  { key: 'trips', label: 'Trips', icon: 'map-marker-path', path: '/reports/trips' },
  { key: 'fuel', label: 'Fuel', icon: 'gas-station-outline', path: '/reports/fuel' },
  { key: 'theft', label: 'Theft & Security', icon: 'shield-alert-outline', path: '/reports/theft' },
  { key: 'maintenance', label: 'Maintenance', icon: 'wrench-outline', path: '/reports/maintenance' },
  { key: 'alerts', label: 'Alerts', icon: 'bell-alert-outline', path: '/reports/alerts' },
];
