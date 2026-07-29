import { useEffect } from 'react';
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
  Typography,
  Divider,
  CircularProgress,
} from '@mui/material';
import { createScheduleSchema, editScheduleSchema, scheduleDefaultValues } from './maintenanceSchemas';
import { MAINTENANCE_TYPE_VALUES, MAINTENANCE_TYPE_LABELS } from '@/constants/maintenance';

/**
 * `vehicle` is create-only - the backend's ADMIN_EDITABLE_FIELDS for a
 * schedule update is just type/intervalKm/intervalDays/notes, so editing a
 * schedule never lets you reassign it to a different vehicle.
 */
const ScheduleFormDialog = ({ open, mode, initialValues, vehicles, onClose, onSubmit }) => {
  const isCreate = mode === 'create';

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(isCreate ? createScheduleSchema : editScheduleSchema),
    defaultValues: scheduleDefaultValues,
  });

  useEffect(() => {
    if (!open) return;
    const converted = { ...scheduleDefaultValues, ...initialValues };
    converted.lastServiceDate = initialValues?.lastServiceDate ? new Date(initialValues.lastServiceDate) : null;
    converted.vehicle = initialValues?.vehicle?._id || initialValues?.vehicle || '';
    reset(converted);
  }, [open, initialValues, reset]);

  const submit = async (values) => {
    const payload = {
      type: values.type,
      intervalKm: values.intervalKm || undefined,
      intervalDays: values.intervalDays || undefined,
      notes: values.notes || undefined,
    };
    if (isCreate) {
      payload.vehicle = values.vehicle;
      if (values.lastServiceOdometer) payload.lastServiceOdometer = values.lastServiceOdometer;
      if (values.lastServiceDate) payload.lastServiceDate = values.lastServiceDate;
    }
    await onSubmit(payload);
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{isCreate ? 'Create maintenance schedule' : 'Edit maintenance schedule'}</DialogTitle>
      <DialogContent>
        <Stack component="form" id="schedule-form" spacing={2.5} sx={{ mt: 0.5 }} onSubmit={handleSubmit(submit)} noValidate>
          <Grid container spacing={2}>
            {isCreate && (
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
            )}
            <Grid item xs={12} sm={isCreate ? 6 : 12}>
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
              <TextField
                label="Interval (km)"
                type="number"
                fullWidth
                error={!!errors.intervalKm}
                helperText={errors.intervalKm?.message}
                {...register('intervalKm')}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Interval (days)"
                type="number"
                fullWidth
                error={!!errors.intervalDays}
                helperText={errors.intervalDays?.message}
                {...register('intervalDays')}
              />
            </Grid>
          </Grid>

          {isCreate && (
            <>
              <Divider />
              <Typography variant="subtitle2" color="text.secondary">
                Prior service baseline (optional - for a vehicle already in use before this system)
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Last service odometer (km)"
                    type="number"
                    fullWidth
                    error={!!errors.lastServiceOdometer}
                    helperText={errors.lastServiceOdometer?.message}
                    {...register('lastServiceOdometer')}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Controller
                    name="lastServiceDate"
                    control={control}
                    render={({ field }) => (
                      <DatePicker
                        label="Last service date"
                        value={field.value}
                        onChange={field.onChange}
                        slotProps={{
                          textField: {
                            name: 'lastServiceDate',
                            fullWidth: true,
                            error: !!errors.lastServiceDate,
                            helperText: errors.lastServiceDate?.message,
                          },
                        }}
                      />
                    )}
                  />
                </Grid>
              </Grid>
            </>
          )}

          <TextField label="Notes (optional)" multiline minRows={2} fullWidth {...register('notes')} />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button
          type="submit"
          form="schedule-form"
          variant="contained"
          disabled={isSubmitting}
          startIcon={isSubmitting ? <CircularProgress size={16} color="inherit" /> : null}
        >
          {isCreate ? 'Create schedule' : 'Save changes'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ScheduleFormDialog;
