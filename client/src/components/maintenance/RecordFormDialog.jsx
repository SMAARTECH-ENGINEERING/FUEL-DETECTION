import { useEffect, useMemo } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Stack,
  TextField,
  MenuItem,
  Button,
  Grid,
  CircularProgress,
} from '@mui/material';
import { recordSchema, recordDefaultValues } from './maintenanceSchemas';
import { MAINTENANCE_TYPE_VALUES, MAINTENANCE_TYPE_LABELS } from '@/constants/maintenance';

/**
 * Logging a record against a linked schedule closes out that schedule's
 * current due-cycle server-side (maintenanceRecord.service.js) - the
 * schedule dropdown is scoped to the selected vehicle's own active
 * schedules so it's never possible to link a record to the wrong vehicle's
 * schedule from the UI.
 */
const RecordFormDialog = ({ open, vehicles, schedules, onClose, onSubmit }) => {
  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(recordSchema),
    defaultValues: recordDefaultValues,
  });

  useEffect(() => {
    if (open) reset(recordDefaultValues);
  }, [open, reset]);

  const selectedVehicle = watch('vehicle');
  const vehicleSchedules = useMemo(
    () => schedules.filter((s) => (s.vehicle?._id || s.vehicle) === selectedVehicle && s.status === 'active'),
    [schedules, selectedVehicle]
  );

  const submit = async (values) => {
    await onSubmit({
      vehicle: values.vehicle,
      schedule: values.schedule || undefined,
      type: values.type,
      serviceDate: values.serviceDate,
      odometerAtService: Number(values.odometerAtService),
      cost: values.cost || undefined,
      vendor: values.vendor || undefined,
      notes: values.notes || undefined,
    });
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Log completed service</DialogTitle>
      <DialogContent>
        <Stack component="form" id="record-form" spacing={2.5} sx={{ mt: 0.5 }} onSubmit={handleSubmit(submit)} noValidate>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <Controller
                name="vehicle"
                control={control}
                render={({ field }) => (
                  <TextField {...field} select label="Vehicle" fullWidth error={!!errors.vehicle} helperText={errors.vehicle?.message}>
                    {vehicles.map((v) => (
                      <MenuItem key={v._id} value={v._id}>
                        {v.registrationNumber}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <Controller
                name="schedule"
                control={control}
                render={({ field }) => (
                  <TextField {...field} select label="Linked schedule (optional)" fullWidth disabled={!selectedVehicle}>
                    <MenuItem value="">No linked schedule</MenuItem>
                    {vehicleSchedules.map((s) => (
                      <MenuItem key={s._id} value={s._id}>
                        {MAINTENANCE_TYPE_LABELS[s.type]}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <Controller
                name="type"
                control={control}
                render={({ field }) => (
                  <TextField {...field} select label="Service type" fullWidth error={!!errors.type} helperText={errors.type?.message}>
                    {MAINTENANCE_TYPE_VALUES.map((value) => (
                      <MenuItem key={value} value={value}>
                        {MAINTENANCE_TYPE_LABELS[value]}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <Controller
                name="serviceDate"
                control={control}
                render={({ field }) => (
                  <DatePicker
                    label="Service date"
                    value={field.value}
                    onChange={field.onChange}
                    slotProps={{
                      textField: {
                        name: 'serviceDate',
                        fullWidth: true,
                        error: !!errors.serviceDate,
                        helperText: errors.serviceDate?.message,
                      },
                    }}
                  />
                )}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Odometer at service (km)"
                type="number"
                fullWidth
                error={!!errors.odometerAtService}
                helperText={errors.odometerAtService?.message}
                {...register('odometerAtService')}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Cost (optional)"
                type="number"
                fullWidth
                error={!!errors.cost}
                helperText={errors.cost?.message}
                {...register('cost')}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField label="Vendor (optional)" fullWidth {...register('vendor')} />
            </Grid>
            <Grid item xs={12}>
              <TextField label="Notes (optional)" multiline minRows={2} fullWidth {...register('notes')} />
            </Grid>
          </Grid>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button
          type="submit"
          form="record-form"
          variant="contained"
          disabled={isSubmitting}
          startIcon={isSubmitting ? <CircularProgress size={16} color="inherit" /> : null}
        >
          Log service
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default RecordFormDialog;
