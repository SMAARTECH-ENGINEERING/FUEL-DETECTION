import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Circle, Polygon, useMapEvents, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import '@/utils/leafletIconFix';
import { Box, Typography, Button, Stack } from '@mui/material';
import { GEOFENCE_TYPES } from '@/constants/geofence';

const DEFAULT_CENTER = [20, 0];
const DEFAULT_ZOOM = 3;

const ClickHandler = ({ type, onCircleClick, onPolygonClick }) => {
  useMapEvents({
    click: (e) => {
      const point = { lat: e.latlng.lat, lng: e.latlng.lng };
      if (type === GEOFENCE_TYPES.CIRCLE) onCircleClick(point);
      else onPolygonClick(point);
    },
  });
  return null;
};

const FitOnce = ({ point }) => {
  const map = useMap();
  useEffect(() => {
    if (point) map.setView([point.lat, point.lng], 13);
    // Only re-center the first time a point becomes available (editing an
    // existing zone) - not on every subsequent click, which would fight the
    // user's own pan/zoom while they're still placing points.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
};

/**
 * Click-to-draw geofence editor: circle mode places a single center point
 * (radius is a numeric field elsewhere in the form, but rendered live here);
 * polygon mode appends a vertex per click, with undo/clear controls since
 * there's no drag-to-edit in this first version.
 */
const GeofenceMapPicker = ({ type, center, radiusKm, polygon, onCenterChange, onPolygonChange }) => {
  const initialPoint = type === GEOFENCE_TYPES.CIRCLE ? center : polygon?.[0];

  const handleCircleClick = (point) => onCenterChange(point);

  const handlePolygonClick = (point) => onPolygonChange([...(polygon || []), point]);

  const handleUndo = () => onPolygonChange((polygon || []).slice(0, -1));
  const handleClear = () => onPolygonChange([]);

  return (
    <Box>
      <Box sx={{ height: 320, width: '100%', '& .leaflet-container': { height: '100%', width: '100%', borderRadius: 1 } }}>
        <MapContainer center={DEFAULT_CENTER} zoom={DEFAULT_ZOOM} scrollWheelZoom>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickHandler type={type} onCircleClick={handleCircleClick} onPolygonClick={handlePolygonClick} />
          {initialPoint && <FitOnce point={initialPoint} />}

          {type === GEOFENCE_TYPES.CIRCLE && center && (
            <>
              <Marker position={[center.lat, center.lng]} />
              {radiusKm > 0 && <Circle center={[center.lat, center.lng]} radius={radiusKm * 1000} pathOptions={{ color: '#2563eb' }} />}
            </>
          )}

          {type === GEOFENCE_TYPES.POLYGON && polygon?.length > 0 && (
            <>
              {polygon.map((p, i) => (
                // eslint-disable-next-line react/no-array-index-key
                <Marker key={i} position={[p.lat, p.lng]} />
              ))}
              {polygon.length >= 3 && (
                <Polygon positions={polygon.map((p) => [p.lat, p.lng])} pathOptions={{ color: '#2563eb' }} />
              )}
            </>
          )}
        </MapContainer>
      </Box>

      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mt: 1 }}>
        <Typography variant="caption" color="text.secondary">
          {type === GEOFENCE_TYPES.CIRCLE
            ? 'Click the map to place the center.'
            : `Click the map to add points (${polygon?.length || 0} placed, need at least 3).`}
        </Typography>
        {type === GEOFENCE_TYPES.POLYGON && (
          <Stack direction="row" spacing={1}>
            <Button size="small" onClick={handleUndo} disabled={!polygon?.length}>
              Undo last
            </Button>
            <Button size="small" color="error" onClick={handleClear} disabled={!polygon?.length}>
              Clear
            </Button>
          </Stack>
        )}
      </Stack>
    </Box>
  );
};

export default GeofenceMapPicker;
