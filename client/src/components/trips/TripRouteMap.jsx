import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import '@/utils/leafletIconFix';
import { Box, Typography } from '@mui/material';
import gpsService from '@/services/gpsService';

const endpointIcon = (color) =>
  L.divIcon({
    className: '',
    html: `<div style="
      width: 16px; height: 16px; border-radius: 50%;
      background: ${color}; border: 2px solid white; box-shadow: 0 0 0 1px rgba(0,0,0,0.25);
    "></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });

const FitToPoints = ({ points }) => {
  const map = useMap();
  useEffect(() => {
    if (points.length === 0) return;
    if (points.length === 1) map.setView(points[0], 14);
    else map.fitBounds(points, { padding: [30, 30] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points.length]);
  return null;
};

/**
 * Small route map for a single trip's detail view - draws the real GPS path
 * for the trip's time window (same `gpsService.getHistory` endpoint Live
 * Tracking uses for its "show trail" feature) plus start/end markers.
 */
const TripRouteMap = ({ trip }) => {
  const [path, setPath] = useState([]);
  const [pathError, setPathError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const params = {
        'timestamp[gte]': trip.startTime,
        limit: 100,
        sort: 'timestamp',
      };
      if (trip.endTime) params['timestamp[lte]'] = trip.endTime;
      try {
        const { data } = await gpsService.getHistory(trip.vehicle?._id || trip.vehicle, params);
        if (!cancelled) setPath(data.map((r) => [r.location.lat, r.location.lng]));
      } catch {
        if (!cancelled) setPathError(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [trip]);

  const startPoint = [trip.startLocation.lat, trip.startLocation.lng];
  const endPoint = trip.endLocation ? [trip.endLocation.lat, trip.endLocation.lng] : null;
  const allPoints = [startPoint, ...(endPoint ? [endPoint] : []), ...path];

  if (pathError) {
    return (
      <Box sx={{ height: 260, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Typography variant="body2" color="text.secondary">
          Route unavailable.
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ height: 260, width: '100%', '& .leaflet-container': { height: '100%', width: '100%', borderRadius: 1 } }}>
      <MapContainer center={startPoint} zoom={13} scrollWheelZoom={false}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitToPoints points={allPoints} />
        {path.length > 1 && <Polyline positions={path} pathOptions={{ color: '#2563eb', weight: 3 }} />}
        <Marker position={startPoint} icon={endpointIcon('#22c55e')} />
        {endPoint && <Marker position={endPoint} icon={endpointIcon('#ef4444')} />}
      </MapContainer>
    </Box>
  );
};

export default TripRouteMap;
