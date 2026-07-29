const FUEL_EVENT_TYPES = Object.freeze({
  REFUEL: 'refuel',
  DROP: 'drop',
});

const FUEL_EVENT_TYPE_VALUES = Object.values(FUEL_EVENT_TYPES);

// A raw signal threshold, not a theft judgment — deciding whether a 'drop'
// is suspicious is Module 12's job. This is the default; Module 21
// (Settings) lets a company override it per-company via getEffectiveSettings.
const FUEL_EVENT_THRESHOLD_PERCENT = 5;

module.exports = { FUEL_EVENT_TYPES, FUEL_EVENT_TYPE_VALUES, FUEL_EVENT_THRESHOLD_PERCENT };
