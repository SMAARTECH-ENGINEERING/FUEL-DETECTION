import { useEffect, useState } from 'react';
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
  Alert,
  CircularProgress,
} from '@mui/material';
import { createDriverSchema, editDriverSchema, driverDefaultValues } from './driverSchemas';
import { DRIVER_STATUS_VALUES, DRIVER_STATUS_LABELS } from '@/constants/driverStatus';
import userService from '@/services/userService';
import driverService from '@/services/driverService';
import { ROLES } from '@/constants/roles';
import LoadingSpinner from '@/components/common/LoadingSpinner';

/**
 * Create mode picks from users who already hold the driver role (Module 6)
 * and don't yet have a profile (computed client-side - no dedicated backend
 * endpoint for "eligible" users exists, and cross-referencing two already-real
 * endpoints is simpler than adding one). Edit mode never lets the underlying
 * user change - the backend has no such field anyway.
 */
const DriverFormDialog = ({ open, mode, initialValues, onClose, onSubmit }) => {
  const [eligibleUsers, setEligibleUsers] = useState(null); // null = loading
  const isCreate = mode === 'create';

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(isCreate ? createDriverSchema : editDriverSchema),
    defaultValues: driverDefaultValues,
  });

  useEffect(() => {
    if (!open) return;
    // The API returns dates as ISO strings, but the DatePicker fields need
    // actual Date objects (or null) - passing the raw string through
    // reset() renders fine on read but throws a type-mismatch warning the
    // moment the field is touched.
    reset({
      ...driverDefaultValues,
      ...initialValues,
      licenseExpiry: initialValues?.licenseExpiry ? new Date(initialValues.licenseExpiry) : null,
      dateOfBirth: initialValues?.dateOfBirth ? new Date(initialValues.dateOfBirth) : null,
    });

    if (isCreate) {
      setEligibleUsers(null);
      Promise.all([
        userService.list({ role: ROLES.DRIVER, limit: 100 }),
        driverService.list({ limit: 100 }),
      ]).then(([usersRes, driversRes]) => {
        const assignedUserIds = new Set(driversRes.data.map((d) => d.user._id));
        setEligibleUsers(usersRes.data.filter((u) => !assignedUserIds.has(u._id)));
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode]);

  const submit = async (values) => {
    await onSubmit(values);
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{isCreate ? 'Add driver' : 'Edit driver profile'}</DialogTitle>
      <DialogContent>
        {isCreate && eligibleUsers === null && <LoadingSpinner label="Loading eligible accounts..." />}

        {isCreate && eligibleUsers?.length === 0 && (
          <Alert severity="info" sx={{ mb: 2 }}>
            No driver accounts are available yet. Invite a user with the Driver role from the Users
            page first, then come back to create their profile here.
          </Alert>
        )}

        {(!isCreate || (eligibleUsers && eligibleUsers.length > 0)) && (
          <Stack component="form" id="driver-form" spacing={2.5} sx={{ mt: 0.5 }} onSubmit={handleSubmit(submit)} noValidate>
            {isCreate ? (
              <Controller
                name="userId"
                control={control}
                render={({ field }) => (
                  <TextField {...field} select label="Driver account" fullWidth error={!!errors.userId} helperText={errors.userId?.message}>
                    {eligibleUsers.map((u) => (
                      <MenuItem key={u._id} value={u._id}>
                        {u.name} ({u.email})
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
            ) : (
              <Typography variant="body2" color="text.secondary">
                {initialValues?.user?.name} ({initialValues?.user?.email})
              </Typography>
            )}

            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  label="License number"
                  fullWidth
                  error={!!errors.licenseNumber}
                  helperText={errors.licenseNumber?.message}
                  {...register('licenseNumber')}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  label="License class (optional)"
                  fullWidth
                  error={!!errors.licenseClass}
                  helperText={errors.licenseClass?.message}
                  {...register('licenseClass')}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <Controller
                  name="licenseExpiry"
                  control={control}
                  render={({ field }) => (
                    <DatePicker
                      label="License expiry"
                      value={field.value}
                      onChange={field.onChange}
                      slotProps={{
                        textField: {
                          name: 'licenseExpiry',
                          fullWidth: true,
                          error: !!errors.licenseExpiry,
                          helperText: errors.licenseExpiry?.message,
                        },
                      }}
                    />
                  )}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <Controller
                  name="dateOfBirth"
                  control={control}
                  render={({ field }) => (
                    <DatePicker
                      label="Date of birth (optional)"
                      value={field.value}
                      onChange={field.onChange}
                      slotProps={{
                        textField: {
                          name: 'dateOfBirth',
                          fullWidth: true,
                          error: !!errors.dateOfBirth,
                          helperText: errors.dateOfBirth?.message,
                        },
                      }}
                    />
                  )}
                />
              </Grid>

              {!isCreate && (
                <Grid item xs={12} sm={6}>
                  <Controller
                    name="status"
                    control={control}
                    render={({ field }) => (
                      <TextField {...field} select label="Status" fullWidth>
                        {DRIVER_STATUS_VALUES.map((status) => (
                          <MenuItem key={status} value={status}>
                            {DRIVER_STATUS_LABELS[status]}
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
              Emergency contact (optional)
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField label="Contact name" fullWidth {...register('emergencyContact.name')} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Contact phone" fullWidth {...register('emergencyContact.phone')} />
              </Grid>
            </Grid>

            <Divider />
            <Typography variant="subtitle2" color="text.secondary">
              Address (optional)
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <TextField label="Street" fullWidth {...register('address.street')} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="City" fullWidth {...register('address.city')} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="State / Province" fullWidth {...register('address.state')} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Country" fullWidth {...register('address.country')} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Postal code" fullWidth {...register('address.postalCode')} />
              </Grid>
            </Grid>
          </Stack>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={isSubmitting}>
          Cancel
        </Button>
        {(!isCreate || (eligibleUsers && eligibleUsers.length > 0)) && (
          <Button
            type="submit"
            form="driver-form"
            variant="contained"
            disabled={isSubmitting}
            startIcon={isSubmitting ? <CircularProgress size={16} color="inherit" /> : null}
          >
            {isCreate ? 'Create profile' : 'Save changes'}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default DriverFormDialog;
