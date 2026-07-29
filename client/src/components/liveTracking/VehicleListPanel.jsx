import { List, ListItemButton, ListItemText, Chip, Stack, Typography, Paper } from '@mui/material';
import { formatDistanceToNow } from 'date-fns';

const STALE_THRESHOLD_MINUTES = 15;

const statusFor = (entry) => {
  if (!entry.location || !entry.timestamp) return { label: 'No signal', color: 'default' };
  const minutesAgo = (Date.now() - new Date(entry.timestamp).getTime()) / 60000;
  return minutesAgo <= STALE_THRESHOLD_MINUTES ? { label: 'Live', color: 'success' } : { label: 'Stale', color: 'warning' };
};

const VehicleListPanel = ({ entries, selectedVehicleId, onSelectVehicle }) => (
  <Paper variant="outlined" sx={{ height: '100%', overflowY: 'auto' }}>
    <List dense disablePadding>
      {entries.map((entry) => {
        const status = statusFor(entry);
        return (
          <ListItemButton
            key={entry.vehicle._id}
            selected={entry.vehicle._id === selectedVehicleId}
            disabled={!entry.location}
            onClick={() => onSelectVehicle(entry.vehicle._id)}
            sx={{ borderBottom: '1px solid', borderColor: 'divider' }}
          >
            <ListItemText
              primary={
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Typography variant="body2" fontWeight={600}>
                    {entry.vehicle.registrationNumber}
                  </Typography>
                  <Chip label={status.label} size="small" color={status.color} variant={status.color === 'default' ? 'outlined' : 'filled'} />
                </Stack>
              }
              secondary={
                <Typography variant="caption" color="text.secondary">
                  {entry.vehicle.year} {entry.vehicle.make} {entry.vehicle.model}
                  {entry.timestamp && ` · ${formatDistanceToNow(new Date(entry.timestamp), { addSuffix: true })}`}
                </Typography>
              }
            />
          </ListItemButton>
        );
      })}
    </List>
  </Paper>
);

export default VehicleListPanel;
