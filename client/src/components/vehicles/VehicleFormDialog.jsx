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
  Divider,
  Typography,
  CircularProgress,
} from '@mui/material';
import { createVehicleSchema, editVehicleSchema, vehicleDefaultValues } from './vehicleSchemas';
import { FUEL_TYPE_VALUES, FUEL_TYPE_LABELS } from '@/constants/fuelType';
import { OPERATIONAL_STATUS_VALUES, VEHICLE_STATUS_LABELS } from '@/constants/vehicleStatus';

const dateFields = ['purchaseDate', 'insuranceExpiry', 'registrationExpiry'];

const VehicleFormDialog = ({ open, mode, initialValues, onClose, onSubmit }) => {
  const isCreate = mode === 'create';

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(isCreate ? createVehicleSchema : editVehicleSchema),
    defaultValues: vehicleDefaultValues,
  });

  useEffect(() => {
    if (!open) return;
    // API returns dates as ISO strings; DatePicker needs Date objects (or null).
    const converted = { ...vehicleDefaultValues, ...initialValues };
    dateFields.forEach((field) => {
      converted[field] = initialValues?.[field] ? new Date(initialValues[field]) : null;
    });
    reset(converted);
  }, [open, initialValues, reset]);

  const submit = async (values) => {
    await onSubmit(values);
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{isCreate ? 'Add vehicle' : 'Edit vehicle'}</DialogTitle>
      <DialogContent>
        <Stack component="form" id="vehicle-form" spacing={2.5} sx={{ mt: 0.5 }} onSubmit={handleSubmit(submit)} noValidate>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Registration number"
                fullWidth
                autoFocus
                error={!!errors.registrationNumber}
                helperText={errors.registrationNumber?.message}
                {...register('registrationNumber')}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="VIN (optional)"
                fullWidth
                error={!!errors.vin}
                helperText={errors.vin?.message}
                {...register('vin')}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Make" fullWidth error={!!errors.make} helperText={errors.make?.message} {...register('make')} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Model" fullWidth error={!!errors.model} helperText={errors.model?.message} {...register('model')} />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                label="Year"
                type="number"
                fullWidth
                error={!!errors.year}
                helperText={errors.year?.message}
                {...register('year')}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField label="Color (optional)" fullWidth {...register('color')} />
            </Grid>
            <Grid item xs={12} sm={4}>
              <Controller
                name="fuelType"
                control={control}
                render={({ field }) => (
                  <TextField {...field} select label="Fuel type" fullWidth error={!!errors.fuelType} helperText={errors.fuelType?.message}>
                    {FUEL_TYPE_VALUES.map((type) => (
                      <MenuItem key={type} value={type}>
                        {FUEL_TYPE_LABELS[type]}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Fuel tank capacity (L)"
                type="number"
                fullWidth
                error={!!errors.fuelTankCapacity}
                helperText={errors.fuelTankCapacity?.message}
                {...register('fuelTankCapacity')}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Odometer reading (km)"
                type="number"
                fullWidth
                error={!!errors.odometerReading}
                helperText={errors.odometerReading?.message}
                {...register('odometerReading')}
              />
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
                          {VEHICLE_STATUS_LABELS[status]}
                        </MenuItem>
                      ))}
                    </TextField>
                  )}
                />
              </Grid>
            )}
          </Grid>

          <Divider />
          <Typography variant="subtitle2" color="text.secondary">
            Dates (optional)
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <Controller
                name="purchaseDate"
                control={control}
                render={({ field }) => (
                  <DatePicker
                    label="Purchase date"
                    value={field.value}
                    onChange={field.onChange}
                    slotProps={{ textField: { name: 'purchaseDate', fullWidth: true } }}
                  />
                )}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <Controller
                name="insuranceExpiry"
                control={control}
                render={({ field }) => (
                  <DatePicker
                    label="Insurance expiry"
                    value={field.value}
                    onChange={field.onChange}
                    slotProps={{ textField: { name: 'insuranceExpiry', fullWidth: true } }}
                  />
                )}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <Controller
                name="registrationExpiry"
                control={control}
                render={({ field }) => (
                  <DatePicker
                    label="Registration expiry"
                    value={field.value}
                    onChange={field.onChange}
                    slotProps={{ textField: { name: 'registrationExpiry', fullWidth: true } }}
                  />
                )}
              />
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
          form="vehicle-form"
          variant="contained"
          disabled={isSubmitting}
          startIcon={isSubmitting ? <CircularProgress size={16} color="inherit" /> : null}
        >
          {isCreate ? 'Create vehicle' : 'Save changes'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default VehicleFormDialog;
