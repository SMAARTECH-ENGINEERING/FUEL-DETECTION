import { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Stack,
  Box,
  Typography,
  Button,
  Chip,
  TextField,
  Divider,
} from '@mui/material';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import { useSnackbar } from 'notistack';
import AlertSeverityChip from './AlertSeverityChip';
import AlertStatusChip from './AlertStatusChip';
import alertService from '@/services/alertService';
import theftAlertService from '@/services/theftAlertService';
import {
  THEFT_ALERT_STATUS_LABELS,
  THEFT_ALERT_STATUS_COLORS,
  THEFT_ALERT_ALLOWED_TRANSITIONS,
} from '@/constants/theftAlert';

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

/**
 * `alert.sourceId` is already the populated source record (findById's
 * populate('sourceId')) - only the 'theft' type has an investigation panel
 * today, but the shape (title/message/severity/status + conditional
 * type-specific detail) is what Module 15/16's geofence/maintenance alerts
 * will slot into the same way.
 */
const AlertDetailDialog = ({ open, onClose, alert, vehicleLabel, onChanged }) => {
  const { enqueueSnackbar } = useSnackbar();
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!alert) return null;

  const isTheft = alert.type === 'theft' && alert.sourceId && typeof alert.sourceId === 'object';
  const theftAlert = isTheft ? alert.sourceId : null;
  const allowedTransitions = theftAlert ? THEFT_ALERT_ALLOWED_TRANSITIONS[theftAlert.status] || [] : [];

  const handleTransition = async (status) => {
    setSubmitting(true);
    try {
      await theftAlertService.updateStatus(theftAlert._id, { status, resolutionNotes: notes || undefined });
      enqueueSnackbar('Theft alert status updated', { variant: 'success' });
      setNotes('');
      onChanged?.();
    } catch (err) {
      enqueueSnackbar(err.message || 'Could not update theft alert status', { variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkRead = async () => {
    try {
      if (alert.status === 'unread') await alertService.markAsRead(alert._id);
      else await alertService.markAsUnread(alert._id);
      onChanged?.();
    } catch (err) {
      enqueueSnackbar(err.message || 'Could not update alert', { variant: 'error' });
    }
  };

  const handleDismiss = async () => {
    try {
      await alertService.dismiss(alert._id);
      enqueueSnackbar('Alert dismissed', { variant: 'success' });
      onChanged?.();
    } catch (err) {
      enqueueSnackbar(err.message || 'Could not dismiss alert', { variant: 'error' });
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <Stack spacing={0.5}>
          <Typography variant="h6" fontWeight={700}>
            {alert.title}
          </Typography>
          <Stack direction="row" spacing={1}>
            <AlertSeverityChip severity={alert.severity} />
            <AlertStatusChip status={alert.status} />
          </Stack>
        </Stack>
        <IconButton onClick={onClose}>
          <CloseRoundedIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        <Stack spacing={2.5}>
          <Typography variant="body2">{alert.message}</Typography>

          <Stack direction="row" spacing={3} flexWrap="wrap" useFlexGap>
            <Stat label="Vehicle" value={vehicleLabel || '—'} />
            <Stat label="Created" value={new Date(alert.createdAt).toLocaleString()} />
          </Stack>

          {isTheft && (
            <>
              <Divider />
              <Box>
                <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.5 }}>
                  <Typography variant="subtitle1" fontWeight={700}>
                    Theft investigation
                  </Typography>
                  <Chip
                    size="small"
                    label={THEFT_ALERT_STATUS_LABELS[theftAlert.status]}
                    color={THEFT_ALERT_STATUS_COLORS[theftAlert.status]}
                  />
                </Stack>

                <Stack direction="row" spacing={3} flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
                  <Stat label="Fuel drop" value={`${theftAlert.dropPercent}%`} />
                  <Stat label="Liters" value={`${theftAlert.dropLiters} L`} />
                  <Stat label="Distance travelled" value={theftAlert.distanceKm != null ? `${theftAlert.distanceKm} km` : '—'} />
                  <Stat
                    label="Vehicle state"
                    value={theftAlert.wasStationary === true ? 'Stationary' : theftAlert.wasStationary === false ? 'Moving' : 'Unknown'}
                  />
                </Stack>

                <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 2 }}>
                  Window: {new Date(theftAlert.windowStart).toLocaleString()} - {new Date(theftAlert.windowEnd).toLocaleString()}
                </Typography>

                {theftAlert.resolutionNotes && (
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Notes: {theftAlert.resolutionNotes}
                  </Typography>
                )}

                {allowedTransitions.length > 0 && (
                  <Stack spacing={1.5}>
                    <TextField
                      label="Resolution notes (optional)"
                      multiline
                      minRows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      fullWidth
                    />
                    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                      {allowedTransitions.includes('acknowledged') && (
                        <Button variant="outlined" disabled={submitting} onClick={() => handleTransition('acknowledged')}>
                          Acknowledge
                        </Button>
                      )}
                      {allowedTransitions.includes('resolved') && (
                        <Button variant="contained" color="success" disabled={submitting} onClick={() => handleTransition('resolved')}>
                          Resolve
                        </Button>
                      )}
                      {allowedTransitions.includes('false_positive') && (
                        <Button variant="text" disabled={submitting} onClick={() => handleTransition('false_positive')}>
                          Mark false positive
                        </Button>
                      )}
                    </Stack>
                  </Stack>
                )}
              </Box>
            </>
          )}
        </Stack>
      </DialogContent>

      <DialogActions>
        <Button onClick={handleMarkRead} disabled={alert.status === 'dismissed'}>
          {alert.status === 'unread' ? 'Mark as read' : 'Mark as unread'}
        </Button>
        <Button onClick={handleDismiss} color="error" disabled={alert.status === 'dismissed'}>
          Dismiss
        </Button>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
};

export default AlertDetailDialog;
