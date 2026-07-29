import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import '@/utils/leafletIconFix';
import { Box, Typography, Button, Stack, Chip } from '@mui/material';
import { formatDistanceToNow } from 'date-fns';
import gpsService from '@/services/gpsService';

const STALE_THRESHOLD_MINUTES = 15;

const vehicleIcon = (isLive) =>
  L.divIcon({
    className: '',
    html: `<div style="
      width: 18px; height: 18px; border-radius: 50%;
      background: ${isLive ? '#22c55e' : '#94a3b8'};
      border: 2px solid white; box-shadow: 0 0 0 1px rgba(0,0,0,0.25);
    "></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });

const FitBoundsOnLoad = ({ points }) => {
  const map = useMap();
  useEffect(() => {
    if (points.length === 0) return;
    if (points.length === 1) {
      map.setView(points[0], 13);
    } else {
      map.fitBounds(points, { padding: [40, 40] });
    }
    // Only run when the point count changes (new fleet loaded), not on every live position tick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points.length]);
  return null;
};

const FlyToSelected = ({ position }) => {
  const map = useMap();
  useEffect(() => {
    if (position) map.flyTo(position, Math.max(map.getZoom(), 14));
  }, [position, map]);
  return null;
};

const FleetMap = ({ entries, selectedVehicleId, onSelectVehicle }) => {
  const [trail, setTrail] = useState({ vehicleId: null, points: [] });

  const withLocation = entries.filter((e) => e.location);
  const points = withLocation.map((e) => [e.location.lat, e.location.lng]);
  const selectedEntry = entries.find((e) => e.vehicle._id === selectedVehicleId && e.location);

  const handleShowTrail = async (vehicleId) => {
    const since = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    const { data } = await gpsService.getHistory(vehicleId, { 'timestamp[gte]': since, limit: 100, sort: 'timestamp' });
    setTrail({ vehicleId, points: data.map((r) => [r.location.lat, r.location.lng]) });
  };

  return (
    <Box sx={{ height: '100%', width: '100%', '& .leaflet-container': { height: '100%', width: '100%', borderRadius: 1 } }}>
      <MapContainer center={[20, 0]} zoom={2} scrollWheelZoom>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <FitBoundsOnLoad points={points} />
        {selectedEntry && <FlyToSelected position={[selectedEntry.location.lat, selectedEntry.location.lng]} />}

        {withLocation.map((entry) => {
          const isLive = entry.timestamp && (Date.now() - new Date(entry.timestamp).getTime()) / 60000 <= STALE_THRESHOLD_MINUTES;
          return (
            <Marker
              key={entry.vehicle._id}
              position={[entry.location.lat, entry.location.lng]}
              icon={vehicleIcon(isLive)}
              eventHandlers={{ click: () => onSelectVehicle(entry.vehicle._id) }}
            >
              <Popup>
                <Stack spacing={0.5} sx={{ minWidth: 180 }}>
                  <Typography variant="subtitle2" fontWeight={700}>
                    {entry.vehicle.registrationNumber}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {entry.vehicle.year} {entry.vehicle.make} {entry.vehicle.model}
                  </Typography>
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.5 }}>
                    <Chip size="small" label={isLive ? 'Live' : 'Stale'} color={isLive ? 'success' : 'default'} />
                    <Typography variant="caption">{entry.speed != null ? `${entry.speed} km/h` : '—'}</Typography>
                  </Stack>
                  <Typography variant="caption" color="text.secondary">
                    Updated {formatDistanceToNow(new Date(entry.timestamp), { addSuffix: true })}
                  </Typography>
                  <Button size="small" onClick={() => handleShowTrail(entry.vehicle._id)} sx={{ alignSelf: 'flex-start', mt: 0.5 }}>
                    Show 2h trail
                  </Button>
                </Stack>
              </Popup>
            </Marker>
          );
        })}

        {trail.points.length > 1 && <Polyline positions={trail.points} pathOptions={{ color: '#2563eb', weight: 3 }} />}
      </MapContainer>
    </Box>
  );
};

export default FleetMap;
