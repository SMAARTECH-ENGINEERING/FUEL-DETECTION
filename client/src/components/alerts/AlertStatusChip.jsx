import { Chip } from '@mui/material';
import { ALERT_STATUS_LABELS } from '@/constants/alert';

const COLORS = { unread: 'info', read: 'default', dismissed: 'default' };

const AlertStatusChip = ({ status }) => (
  <Chip
    size="small"
    label={ALERT_STATUS_LABELS[status] || status}
    color={COLORS[status] || 'default'}
    variant={status === 'unread' ? 'filled' : 'outlined'}
  />
);

export default AlertStatusChip;
