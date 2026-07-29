import { useEffect, useState } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Stack, TextField, MenuItem, Button, Alert, CircularProgress } from '@mui/material';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import driverService from '@/services/driverService';
import { DRIVER_STATUSES } from '@/constants/driverStatus';

/**
 * Lists drivers with no current vehicle assignment (server enforces this too,
 * see server/src/services/vehicle.service.js's assignDriver - this is UX
 * pre-filtering, not the source of truth for the constraint).
 */
const AssignDriverDialog = ({ open, vehicle, onClose, onSubmit }) => {
  const [availableDrivers, setAvailableDrivers] = useState(null);
  const [selectedDriverId, setSelectedDriverId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSelectedDriverId('');
    setAvailableDrivers(null);
    driverService.list({ status: DRIVER_STATUSES.ACTIVE, limit: 100 }).then(({ data }) => {
      setAvailableDrivers(data.filter((d) => !d.assignedVehicle));
    });
  }, [open]);

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      await onSubmit(selectedDriverId);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Assign driver to {vehicle?.registrationNumber}</DialogTitle>
      <DialogContent>
        {availableDrivers === null && <LoadingSpinner label="Loading available drivers..." />}

        {availableDrivers?.length === 0 && (
          <Alert severity="info">
            No active, unassigned drivers are available right now. Add a driver or unassign one from
            another vehicle first.
          </Alert>
        )}

        {availableDrivers && availableDrivers.length > 0 && (
          <Stack spacing={2} sx={{ mt: 0.5 }}>
            <TextField
              select
              label="Driver"
              fullWidth
              value={selectedDriverId}
              onChange={(e) => setSelectedDriverId(e.target.value)}
            >
              {availableDrivers.map((driver) => (
                <MenuItem key={driver._id} value={driver._id}>
                  {driver.user?.name} ({driver.licenseNumber})
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={submitting}>
          Cancel
        </Button>
        {availableDrivers && availableDrivers.length > 0 && (
          <Button
            variant="contained"
            disabled={!selectedDriverId || submitting}
            onClick={handleSubmit}
            startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : null}
          >
            Assign
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default AssignDriverDialog;
