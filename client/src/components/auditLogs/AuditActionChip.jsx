import { Chip } from '@mui/material';
import { AUDIT_ACTION_LABELS, AUDIT_ACTION_COLORS } from '@/constants/auditLog';

const AuditActionChip = ({ action }) => (
  <Chip size="small" label={AUDIT_ACTION_LABELS[action] || action} color={AUDIT_ACTION_COLORS[action] || 'default'} variant="outlined" />
);

export default AuditActionChip;
