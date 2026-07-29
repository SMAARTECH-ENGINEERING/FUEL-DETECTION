import { Chip } from '@mui/material';
import { TRIP_STATUS_LABELS, TRIP_STATUS_COLORS } from '@/constants/tripManagement';

const TripStatusChip = ({ status }) => (
  <Chip
    size="small"
    label={TRIP_STATUS_LABELS[status] || status}
    color={TRIP_STATUS_COLORS[status] || 'default'}
    variant={status === 'in_progress' ? 'filled' : 'outlined'}
  />
);

export default TripStatusChip;
