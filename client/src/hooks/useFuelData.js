import { useCallback, useEffect, useState } from 'react';
import fuelService from '@/services/fuelService';

/**
 * All 4 fuel endpoints are vehicle-scoped (no fleet-wide endpoint exists on
 * the backend), so this hook fetches current level + history + events +
 * consumption for one selected vehicle/range at a time - mirrors the
 * composition style of useFleetLocations (Module 11) but without a socket
 * layer, since fuel readings aren't streamed to the client individually.
 */
const useFuelData = (vehicleId, sinceIso) => {
  const [current, setCurrent] = useState(null);
  const [history, setHistory] = useState([]);
  const [events, setEvents] = useState([]);
  const [consumption, setConsumption] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    if (!vehicleId) {
      setCurrent(null);
      setHistory([]);
      setEvents([]);
      setConsumption(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const rangeParams = { 'timestamp[gte]': sinceIso, limit: 100, sort: 'timestamp' };
      const [currentRes, historyRes, eventsRes, consumptionRes] = await Promise.all([
        fuelService.getCurrentLevel(vehicleId).catch((err) => (err.statusCode === 404 ? { data: null } : Promise.reject(err))),
        fuelService.getHistory(vehicleId, rangeParams),
        fuelService.getEvents(vehicleId, { 'currentTimestamp[gte]': sinceIso, limit: 100, sort: '-currentTimestamp' }),
        fuelService.getConsumption(vehicleId, { 'timestamp[gte]': sinceIso }),
      ]);
      setCurrent(currentRes.data);
      setHistory(historyRes.data);
      setEvents(eventsRes.data);
      setConsumption(consumptionRes.data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [vehicleId, sinceIso]);

  useEffect(() => {
    load();
  }, [load]);

  return { current, history, events, consumption, loading, error, refetch: load };
};

export default useFuelData;
