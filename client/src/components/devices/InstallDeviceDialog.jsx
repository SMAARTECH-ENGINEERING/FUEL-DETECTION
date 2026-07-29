import { useEffect, useState } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Stack, TextField, MenuItem, Button, Alert, CircularProgress } from '@mui/material';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import vehicleService from '@/services/vehicleService';

/**
 * Unlike Vehicle<->Driver (1:1), a vehicle can have several devices installed
 * at once (server/src/services/device.service.js's install() only checks
 * that *this device* isn't already installed elsewhere) - so every company
 * vehicle is a valid target, no eligibility filtering needed.
 */
const InstallDeviceDialog = ({ open, device, onClose, onSubmit }) => {
  const [vehicles, setVehicles] = useState(null);
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSelectedVehicleId('');
    setVehicles(null);
    vehicleService.list({ limit: 100 }).then(({ data }) => setVehicles(data));
  }, [open]);

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      await onSubmit(selectedVehicleId);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Install {device?.serialNumber} into a vehicle</DialogTitle>
      <DialogContent>
        {vehicles === null && <LoadingSpinner label="Loading vehicles..." />}

        {vehicles?.length === 0 && (
          <Alert severity="info">Add a vehicle first from the Vehicles page, then come back to install this device.</Alert>
        )}

        {vehicles && vehicles.length > 0 && (
          <Stack spacing={2} sx={{ mt: 0.5 }}>
            <TextField select label="Vehicle" fullWidth value={selectedVehicleId} onChange={(e) => setSelectedVehicleId(e.target.value)}>
              {vehicles.map((vehicle) => (
                <MenuItem key={vehicle._id} value={vehicle._id}>
                  {vehicle.registrationNumber} ({vehicle.year} {vehicle.make} {vehicle.model})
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
        {vehicles && vehicles.length > 0 && (
          <Button
            variant="contained"
            disabled={!selectedVehicleId || submitting}
            onClick={handleSubmit}
            startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : null}
          >
            Install
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default InstallDeviceDialog;
