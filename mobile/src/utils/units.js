// Display-only conversion — every write path (Add/Edit Vehicle's odometer &
// tank capacity, geofence radius) stays literal metric input, since the
// backend always stores km/liters internally regardless of this preference.
// Converting those bidirectionally (display <-> submit) was judged not
// worth the rounding/confusion risk for this module; see README.
export const UNIT_SYSTEMS = {
  METRIC: 'metric',
  IMPERIAL: 'imperial',
};

const KM_TO_MI = 0.621371;
const L_TO_GAL = 0.264172;

// Raw numeric conversion (no unit suffix, no rounding-to-string) — for
// chart data points and anywhere else a plain number is needed rather than
// a display string.
export function distanceValue(km, system) {
  if (km == null || Number.isNaN(km)) return null;
  return system === UNIT_SYSTEMS.IMPERIAL ? km * KM_TO_MI : km;
}

export function distanceUnitLabel(system) {
  return system === UNIT_SYSTEMS.IMPERIAL ? 'mi' : 'km';
}

export function formatDistance(km, system, { decimals = 1 } = {}) {
  if (km == null || Number.isNaN(km)) return '—';
  return system === UNIT_SYSTEMS.IMPERIAL
    ? `${(km * KM_TO_MI).toFixed(decimals)} mi`
    : `${km.toFixed(decimals)} km`;
}

export function formatSpeed(kmh, system, { decimals = 0 } = {}) {
  if (kmh == null || Number.isNaN(kmh)) return '—';
  return system === UNIT_SYSTEMS.IMPERIAL
    ? `${(kmh * KM_TO_MI).toFixed(decimals)} mph`
    : `${kmh.toFixed(decimals)} km/h`;
}

export function formatVolume(liters, system, { decimals = 1 } = {}) {
  if (liters == null || Number.isNaN(liters)) return '—';
  return system === UNIT_SYSTEMS.IMPERIAL
    ? `${(liters * L_TO_GAL).toFixed(decimals)} gal`
    : `${liters.toFixed(decimals)} L`;
}

// L/100km's imperial analogue is MPG (miles per gallon) — a genuinely
// different formula (and an inverted one: higher is better in mpg, lower is
// better in L/100km), not just swapping the two units in the same formula.
export function formatEfficiency(litersPer100Km, system, { decimals = 1 } = {}) {
  if (litersPer100Km == null || Number.isNaN(litersPer100Km) || litersPer100Km <= 0) return '—';
  if (system === UNIT_SYSTEMS.IMPERIAL) {
    const mpg = 235.215 / litersPer100Km;
    return `${mpg.toFixed(decimals)} mpg`;
  }
  return `${litersPer100Km.toFixed(decimals)} L/100km`;
}
