const FUEL_TYPES = Object.freeze({
  PETROL: 'petrol',
  DIESEL: 'diesel',
  CNG: 'cng',
  ELECTRIC: 'electric',
  HYBRID: 'hybrid',
});

const FUEL_TYPE_VALUES = Object.values(FUEL_TYPES);

module.exports = { FUEL_TYPES, FUEL_TYPE_VALUES };
