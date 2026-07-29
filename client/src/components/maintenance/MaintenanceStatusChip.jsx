import { Chip } from '@mui/material';
import { MAINTENANCE_SCHEDULE_STATUSES, MAINTENANCE_SCHEDULE_STATUS_COLORS } from '@/constants/maintenance';

const MaintenanceStatusChip = ({ status }) => (
  <Chip
    size="small"
    label={status === MAINTENANCE_SCHEDULE_STATUSES.ACTIVE ? 'Active' : 'Inactive'}
    color={MAINTENANCE_SCHEDULE_STATUS_COLORS[status] || 'default'}
    variant={status === MAINTENANCE_SCHEDULE_STATUSES.ACTIVE ? 'filled' : 'outlined'}
  />
);

export default MaintenanceStatusChip;
