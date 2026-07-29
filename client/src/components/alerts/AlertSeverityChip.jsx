import { Chip } from '@mui/material';
import { ALERT_SEVERITY_LABELS, ALERT_SEVERITY_COLORS } from '@/constants/alert';

const AlertSeverityChip = ({ severity }) => (
  <Chip
    size="small"
    label={ALERT_SEVERITY_LABELS[severity] || severity}
    color={ALERT_SEVERITY_COLORS[severity] || 'default'}
    variant={severity === 'high' ? 'filled' : 'outlined'}
  />
);

export default AlertSeverityChip;
