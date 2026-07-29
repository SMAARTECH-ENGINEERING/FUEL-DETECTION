import { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Dialog, DialogTitle, DialogContent, DialogActions, Stack, TextField, MenuItem, Button, Grid, CircularProgress } from '@mui/material';
import { createDeviceSchema, editDeviceSchema, deviceDefaultValues } from './deviceSchemas';
import { DEVICE_TYPE_VALUES, DEVICE_TYPE_LABELS } from '@/constants/deviceType';
import { OPERATIONAL_STATUS_VALUES, DEVICE_STATUS_LABELS } from '@/constants/deviceStatus';

const DeviceFormDialog = ({ open, mode, initialValues, onClose, onSubmit }) => {
  const isCreate = mode === 'create';

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(isCreate ? createDeviceSchema : editDeviceSchema),
    defaultValues: deviceDefaultValues,
  });

  useEffect(() => {
    if (!open) return;
    reset({ ...deviceDefaultValues, ...initialValues });
  }, [open, initialValues, reset]);

  const submit = async (values) => {
    await onSubmit(values);
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{isCreate ? 'Register device' : 'Edit device'}</DialogTitle>
      <DialogContent>
        <Stack component="form" id="device-form" spacing={2.5} sx={{ mt: 0.5 }} onSubmit={handleSubmit(submit)} noValidate>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <Controller
                name="deviceType"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    select
                    label="Device type"
                    fullWidth
                    autoFocus
                    error={!!errors.deviceType}
                    helperText={errors.deviceType?.message}
                  >
                    {DEVICE_TYPE_VALUES.map((type) => (
                      <MenuItem key={type} value={type}>
                        {DEVICE_TYPE_LABELS[type]}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Serial number"
                fullWidth
                error={!!errors.serialNumber}
                helperText={errors.serialNumber?.message}
                {...register('serialNumber')}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="IMEI (optional)"
                fullWidth
                error={!!errors.imei}
                helperText={errors.imei?.message || '15 digits'}
                {...register('imei')}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="SIM number (optional)" fullWidth {...register('simNumber')} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Manufacturer (optional)" fullWidth {...register('manufacturer')} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Model (optional)" fullWidth {...register('model')} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Firmware version (optional)" fullWidth {...register('firmwareVersion')} />
            </Grid>

            {!isCreate && (
              <Grid item xs={12} sm={6}>
                <Controller
                  name="status"
                  control={control}
                  render={({ field }) => (
                    <TextField {...field} select label="Status" fullWidth>
                      {OPERATIONAL_STATUS_VALUES.map((status) => (
                        <MenuItem key={status} value={status}>
                          {DEVICE_STATUS_LABELS[status]}
                        </MenuItem>
                      ))}
                    </TextField>
                  )}
                />
              </Grid>
            )}
          </Grid>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button
          type="submit"
          form="device-form"
          variant="contained"
          disabled={isSubmitting}
          startIcon={isSubmitting ? <CircularProgress size={16} color="inherit" /> : null}
        >
          {isCreate ? 'Register device' : 'Save changes'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default DeviceFormDialog;
