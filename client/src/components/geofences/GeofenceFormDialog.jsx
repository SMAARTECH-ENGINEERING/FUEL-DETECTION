import { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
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
  Chip,
  CircularProgress,
} from '@mui/material';
import GeofenceMapPicker from './GeofenceMapPicker';
import { geofenceSchema, geofenceDefaultValues } from './geofenceSchemas';
import {
  GEOFENCE_TYPES,
  GEOFENCE_TYPE_VALUES,
  GEOFENCE_TYPE_LABELS,
  GEOFENCE_APPLIES_TO,
  GEOFENCE_APPLIES_TO_VALUES,
  GEOFENCE_APPLIES_TO_LABELS,
  GEOFENCE_ALERT_ON_VALUES,
  GEOFENCE_ALERT_ON_LABELS,
} from '@/constants/geofence';

const GeofenceFormDialog = ({ open, mode, initialValues, vehicles, onClose, onSubmit }) => {
  const isCreate = mode === 'create';

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(geofenceSchema),
    defaultValues: geofenceDefaultValues,
  });

  useEffect(() => {
    if (!open) return;
    reset({ ...geofenceDefaultValues, ...initialValues });
  }, [open, initialValues, reset]);

  const type = watch('type');
  const appliesTo = watch('appliesTo');
  const center = watch('center');
  const radiusKm = watch('radiusKm');
  const polygon = watch('polygon');

  const submit = async (values) => {
    const payload = {
      name: values.name,
      type: values.type,
      appliesTo: values.appliesTo,
      alertOn: values.alertOn,
      ...(values.type === GEOFENCE_TYPES.CIRCLE
        ? { center: values.center, radiusKm: Number(values.radiusKm) }
        : { polygon: values.polygon }),
      ...(values.appliesTo === GEOFENCE_APPLIES_TO.SPECIFIC_VEHICLES ? { vehicles: values.vehicles } : {}),
    };
    await onSubmit(payload);
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{isCreate ? 'Create geofence' : 'Edit geofence'}</DialogTitle>
      <DialogContent>
        <Stack component="form" id="geofence-form" spacing={2.5} sx={{ mt: 0.5 }} onSubmit={handleSubmit(submit)} noValidate>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={7}>
              <TextField
                label="Zone name"
                fullWidth
                autoFocus
                error={!!errors.name}
                helperText={errors.name?.message}
                {...register('name')}
              />
            </Grid>
            <Grid item xs={12} sm={5}>
              <Controller
                name="type"
                control={control}
                render={({ field }) => (
                  <TextField {...field} select label="Shape" fullWidth>
                    {GEOFENCE_TYPE_VALUES.map((value) => (
                      <MenuItem key={value} value={value}>
                        {GEOFENCE_TYPE_LABELS[value]}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
            </Grid>

            {type === GEOFENCE_TYPES.CIRCLE && (
              <Grid item xs={12} sm={5}>
                <TextField
                  label="Radius (km)"
                  type="number"
                  fullWidth
                  error={!!errors.radiusKm}
                  helperText={errors.radiusKm?.message}
                  {...register('radiusKm')}
                />
              </Grid>
            )}
          </Grid>

          <GeofenceMapPicker
            type={type}
            center={center}
            radiusKm={Number(radiusKm) || 0}
            polygon={polygon}
            onCenterChange={(point) => setValue('center', point, { shouldValidate: true })}
            onPolygonChange={(points) => setValue('polygon', points, { shouldValidate: true })}
          />
          {(errors.center || errors.polygon) && (
            <Chip
              size="small"
              color="error"
              variant="outlined"
              label={errors.center?.message || errors.polygon?.message}
            />
          )}

          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <Controller
                name="alertOn"
                control={control}
                render={({ field }) => (
                  <TextField {...field} select label="Alert on" fullWidth>
                    {GEOFENCE_ALERT_ON_VALUES.map((value) => (
                      <MenuItem key={value} value={value}>
                        {GEOFENCE_ALERT_ON_LABELS[value]}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <Controller
                name="appliesTo"
                control={control}
                render={({ field }) => (
                  <TextField {...field} select label="Applies to" fullWidth>
                    {GEOFENCE_APPLIES_TO_VALUES.map((value) => (
                      <MenuItem key={value} value={value}>
                        {GEOFENCE_APPLIES_TO_LABELS[value]}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
            </Grid>

            {appliesTo === GEOFENCE_APPLIES_TO.SPECIFIC_VEHICLES && (
              <Grid item xs={12}>
                <Controller
                  name="vehicles"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      select
                      label="Vehicles"
                      fullWidth
                      error={!!errors.vehicles}
                      helperText={errors.vehicles?.message}
                      SelectProps={{
                        multiple: true,
                        renderValue: (selected) =>
                          vehicles
                            .filter((v) => selected.includes(v._id))
                            .map((v) => v.registrationNumber)
                            .join(', '),
                      }}
                    >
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
          </Grid>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button
          type="submit"
          form="geofence-form"
          variant="contained"
          disabled={isSubmitting}
          startIcon={isSubmitting ? <CircularProgress size={16} color="inherit" /> : null}
        >
          {isCreate ? 'Create zone' : 'Save changes'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default GeofenceFormDialog;
