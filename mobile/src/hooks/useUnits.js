import { useSelector } from 'react-redux';
import * as units from '../utils/units';

// Bound formatters for the current unit preference — every screen showing
// distance/speed/volume should read this instead of hardcoding "km"/"L".
export default function useUnits() {
  const system = useSelector((state) => state.settings.units);

  return {
    system,
    formatDistance: (km, opts) => units.formatDistance(km, system, opts),
    formatSpeed: (kmh, opts) => units.formatSpeed(kmh, system, opts),
    formatVolume: (liters, opts) => units.formatVolume(liters, system, opts),
    formatEfficiency: (litersPer100Km, opts) => units.formatEfficiency(litersPer100Km, system, opts),
    distanceValue: (km) => units.distanceValue(km, system),
    distanceUnitLabel: units.distanceUnitLabel(system),
  };
}
