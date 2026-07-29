/** Mirrors server/src/constants/fuelType.js - keep in sync with the backend. */
export const FUEL_TYPES = {
  PETROL: 'petrol',
  DIESEL: 'diesel',
  CNG: 'cng',
  ELECTRIC: 'electric',
  HYBRID: 'hybrid',
};

export const FUEL_TYPE_VALUES = Object.values(FUEL_TYPES);

export const FUEL_TYPE_LABELS = {
  [FUEL_TYPES.PETROL]: 'Petrol',
  [FUEL_TYPES.DIESEL]: 'Diesel',
  [FUEL_TYPES.CNG]: 'CNG',
  [FUEL_TYPES.ELECTRIC]: 'Electric',
  [FUEL_TYPES.HYBRID]: 'Hybrid',
};
