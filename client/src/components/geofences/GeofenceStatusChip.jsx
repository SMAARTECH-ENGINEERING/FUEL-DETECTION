import { Chip } from '@mui/material';
import { GEOFENCE_STATUS_LABELS, GEOFENCE_STATUS_COLORS, GEOFENCE_STATUSES } from '@/constants/geofence';

const GeofenceStatusChip = ({ status }) => (
  <Chip
    size="small"
    label={GEOFENCE_STATUS_LABELS[status] || status}
    color={GEOFENCE_STATUS_COLORS[status] || 'default'}
    variant={status === GEOFENCE_STATUSES.ACTIVE ? 'filled' : 'outlined'}
  />
);

export default GeofenceStatusChip;
