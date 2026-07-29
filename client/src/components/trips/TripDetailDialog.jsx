import { Dialog, DialogTitle, DialogContent, IconButton, Stack, Box, Typography, Divider } from '@mui/material';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import TripStatusChip from './TripStatusChip';
import TripRouteMap from './TripRouteMap';

const Stat = ({ label, value }) => (
  <Box>
    <Typography variant="caption" color="text.secondary">
      {label}
    </Typography>
    <Typography variant="subtitle1" fontWeight={700}>
      {value}
    </Typography>
  </Box>
);

const formatDuration = (seconds) => {
  if (seconds == null) return '—';
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.round((seconds % 3600) / 60);
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
};

const TripDetailDialog = ({ open, onClose, trip }) => {
  if (!trip) return null;

  const vehicleLabel = trip.vehicle?.registrationNumber || 'Unknown vehicle';
  const driverLabel = trip.driver?.user?.name || 'Unassigned';

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Stack>
          <Typography variant="h6" fontWeight={700}>
            {vehicleLabel}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {driverLabel}
          </Typography>
        </Stack>
        <IconButton onClick={onClose}>
          <CloseRoundedIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        <Stack spacing={2.5}>
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <TripStatusChip status={trip.status} />
            <Typography variant="body2" color="text.secondary">
              Started {new Date(trip.startTime).toLocaleString()}
              {trip.endTime && ` · Ended ${new Date(trip.endTime).toLocaleString()}`}
            </Typography>
          </Stack>

          <TripRouteMap trip={trip} />

          <Stack direction="row" spacing={3} flexWrap="wrap" useFlexGap>
            <Stat label="Distance" value={trip.distanceKm != null ? `${trip.distanceKm.toFixed(1)} km` : '—'} />
            <Stat label="Duration" value={formatDuration(trip.durationSeconds)} />
            <Stat label="Avg speed" value={trip.avgSpeed != null ? `${trip.avgSpeed.toFixed(0)} km/h` : '—'} />
            <Stat label="Max speed" value={trip.maxSpeed != null ? `${trip.maxSpeed.toFixed(0)} km/h` : '—'} />
          </Stack>

          <Divider />

          <Stack direction="row" spacing={3} flexWrap="wrap" useFlexGap>
            <Stat label="Start odometer" value={trip.startOdometer != null ? `${trip.startOdometer} km` : '—'} />
            <Stat label="End odometer" value={trip.endOdometer != null ? `${trip.endOdometer} km` : '—'} />
          </Stack>
        </Stack>
      </DialogContent>
    </Dialog>
  );
};

export default TripDetailDialog;
