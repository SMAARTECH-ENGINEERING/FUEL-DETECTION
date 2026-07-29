import { useEffect, useMemo, useState } from 'react';
import { subDays } from 'date-fns';
import {
  Alert,
  Box,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import FuelLevelMeter from '@/components/fuelMonitoring/FuelLevelMeter';
import FuelLevelChart from '@/components/fuelMonitoring/FuelLevelChart';
import FuelEventsTable from '@/components/fuelMonitoring/FuelEventsTable';
import ConsumptionSummaryCard from '@/components/fuelMonitoring/ConsumptionSummaryCard';
import useFuelData from '@/hooks/useFuelData';
import vehicleService from '@/services/vehicleService';

const RANGE_OPTIONS = [
  { value: 1, label: 'Last 24 hours' },
  { value: 7, label: 'Last 7 days' },
  { value: 30, label: 'Last 30 days' },
];

/**
 * Every fuel endpoint is vehicle-scoped (server/src/routes/fuel.routes.js
 * has no fleet-wide list), so this page leads with a vehicle selector -
 * unlike Live Tracking (Module 11) there's no multi-vehicle view to fall
 * back to.
 */
const FuelMonitoringPage = () => {
  const [vehicles, setVehicles] = useState([]);
  const [vehiclesLoading, setVehiclesLoading] = useState(true);
  const [vehiclesError, setVehiclesError] = useState(null);
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [rangeDays, setRangeDays] = useState(7);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setVehiclesLoading(true);
      try {
        const res = await vehicleService.list({ limit: 100 });
        if (cancelled) return;
        setVehicles(res.data);
        if (res.data.length > 0) setSelectedVehicleId(res.data[0]._id);
      } catch (err) {
        if (!cancelled) setVehiclesError(err);
      } finally {
        if (!cancelled) setVehiclesLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const sinceIso = useMemo(() => subDays(new Date(), rangeDays).toISOString(), [rangeDays]);
  const { current, history, events, consumption, loading, error } = useFuelData(selectedVehicleId, sinceIso);

  if (vehiclesLoading) return <LoadingSpinner label="Loading vehicles..." />;

  if (vehiclesError) {
    return (
      <Alert severity="error">
        Could not load vehicles: {vehiclesError.message || 'Something went wrong.'}
      </Alert>
    );
  }

  if (vehicles.length === 0) {
    return (
      <Stack spacing={2}>
        <Typography variant="h5" fontWeight={700}>
          Fuel Monitoring
        </Typography>
        <Alert severity="info">
          No vehicles registered yet. Add a vehicle from the Vehicles page to start monitoring its fuel.
        </Alert>
      </Stack>
    );
  }

  return (
    <Stack spacing={2.5}>
      <Box>
        <Typography variant="h5" fontWeight={700}>
          Fuel Monitoring
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Fuel level, detected refuel/drop events, and consumption for a selected vehicle and range.
        </Typography>
      </Box>

      <Paper variant="outlined" sx={{ p: 2 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField
            select
            label="Vehicle"
            value={selectedVehicleId}
            onChange={(e) => setSelectedVehicleId(e.target.value)}
            sx={{ minWidth: 240 }}
          >
            {vehicles.map((vehicle) => (
              <MenuItem key={vehicle._id} value={vehicle._id}>
                {vehicle.registrationNumber}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            label="Range"
            value={rangeDays}
            onChange={(e) => setRangeDays(Number(e.target.value))}
            sx={{ minWidth: 180 }}
          >
            {RANGE_OPTIONS.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </TextField>
        </Stack>
      </Paper>

      {error && (
        <Alert severity="error">
          Could not load fuel data: {error.message || 'Something went wrong.'}
        </Alert>
      )}

      {loading ? (
        <LoadingSpinner label="Loading fuel data..." />
      ) : (
        <>
          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'column', md: 'row' },
              gap: 2.5,
            }}
          >
            <Box sx={{ width: { xs: '100%', md: 300 }, flexShrink: 0 }}>
              <Stack spacing={2.5}>
                <FuelLevelMeter current={current} />
                <ConsumptionSummaryCard consumption={consumption} />
              </Stack>
            </Box>
            <Paper variant="outlined" sx={{ p: 2, flex: 1, minWidth: 0 }}>
              <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>
                Fuel level history
              </Typography>
              <FuelLevelChart history={history} events={events} />
            </Paper>
          </Box>

          <FuelEventsTable events={events} loading={loading} />
        </>
      )}
    </Stack>
  );
};

export default FuelMonitoringPage;
