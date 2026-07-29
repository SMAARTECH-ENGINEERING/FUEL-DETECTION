import { useState } from 'react';
import { Box, Stack, Typography, Alert } from '@mui/material';
import FleetMap from '@/components/liveTracking/FleetMap';
import VehicleListPanel from '@/components/liveTracking/VehicleListPanel';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import useFleetLocations from '@/hooks/useFleetLocations';

const LiveTrackingPage = () => {
  const { vehicles, loading, error } = useFleetLocations();
  const [selectedVehicleId, setSelectedVehicleId] = useState(null);

  if (loading) return <LoadingSpinner label="Loading fleet locations..." />;

  if (error) {
    return (
      <Alert severity="error">
        Could not load live tracking data: {error.message || 'Something went wrong.'}
      </Alert>
    );
  }

  if (vehicles.length === 0) {
    return (
      <Stack spacing={2}>
        <Typography variant="h5" fontWeight={700}>
          Live Tracking
        </Typography>
        <Alert severity="info">
          No vehicles registered yet. Add a vehicle from the Vehicles page to start tracking it here.
        </Alert>
      </Stack>
    );
  }

  const hasAnyLocation = vehicles.some((v) => v.location);

  return (
    <Stack spacing={2} sx={{ height: '100%' }}>
      <Box>
        <Typography variant="h5" fontWeight={700}>
          Live Tracking
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Real-time fleet positions - updates automatically as devices report new GPS data.
        </Typography>
      </Box>

      {!hasAnyLocation && (
        <Alert severity="info">
          None of your vehicles have reported a GPS location yet. Positions will appear here as soon
          as their devices start sending telemetry.
        </Alert>
      )}

      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          gap: 2,
          height: { xs: 'auto', md: 600 },
          minHeight: 0,
        }}
      >
        <Box sx={{ width: { xs: '100%', md: 300 }, height: { xs: 300, md: '100%' }, flexShrink: 0 }}>
          <VehicleListPanel entries={vehicles} selectedVehicleId={selectedVehicleId} onSelectVehicle={setSelectedVehicleId} />
        </Box>
        <Box sx={{ flex: 1, height: { xs: 400, md: '100%' }, minWidth: 0 }}>
          <FleetMap entries={vehicles} selectedVehicleId={selectedVehicleId} onSelectVehicle={setSelectedVehicleId} />
        </Box>
      </Box>
    </Stack>
  );
};

export default LiveTrackingPage;
