import { useCallback, useEffect, useState } from 'react';
import useSocket from './useSocket';
import useAuth from './useAuth';
import gpsService from '@/services/gpsService';
import vehicleService from '@/services/vehicleService';

/**
 * Merges the full vehicle roster (Module 9) with the latest-per-vehicle GPS
 * snapshot (GET /gps/fleet), then keeps it live via the /gps Socket.IO
 * namespace's `vehicle:location` event (server/src/sockets/gps.namespace.js).
 * Vehicles with no GPS reading yet are kept in the list with `location: null`
 * - "no signal" is real fleet information, not something to hide.
 */
const useFleetLocations = () => {
  const { isAuthenticated } = useAuth();
  const socket = useSocket('/gps', { enabled: isAuthenticated });

  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [vehiclesRes, fleetRes] = await Promise.all([
        vehicleService.list({ limit: 100 }),
        gpsService.getFleetLocations(),
      ]);

      const locationByVehicleId = new Map(fleetRes.data.map((record) => [record.vehicle, record]));

      setVehicles(
        vehiclesRes.data.map((vehicle) => {
          const record = locationByVehicleId.get(vehicle._id);
          return {
            vehicle,
            location: record?.location || null,
            speed: record?.speed ?? null,
            heading: record?.heading ?? null,
            timestamp: record?.timestamp || null,
          };
        })
      );
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!socket) return undefined;

    const handleLocation = (record) => {
      setVehicles((prev) =>
        prev.map((entry) =>
          entry.vehicle._id === record.vehicle
            ? { ...entry, location: record.location, speed: record.speed, heading: record.heading, timestamp: record.timestamp }
            : entry
        )
      );
    };

    socket.on('vehicle:location', handleLocation);
    return () => socket.off('vehicle:location', handleLocation);
  }, [socket]);

  return { vehicles, loading, error, refetch: load };
};

export default useFleetLocations;
