import { useEffect, useMemo, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Box, Stack, Typography, TextField, MenuItem, Button, Divider, CircularProgress, Alert } from '@mui/material';
import { useSnackbar } from 'notistack';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import settingsService from '@/services/settingsService';
import { settingsSchema, settingsDefaultValues } from '@/components/settings/settingsSchema';

// Same mechanism the backend validates against (Intl.DateTimeFormat), so
// every option this list offers is guaranteed to pass server-side too.
// 'UTC' itself - the actual default every company starts with - is not
// part of Intl.supportedValuesOf('timeZone')'s canonical IANA list (it
// only accepts 'UTC' as an alias, doesn't advertise it), so without adding
// it back explicitly the default value would never match any option and
// the select would render blank for every company that hasn't customized
// their timezone yet.
const TIMEZONES = [
  'UTC',
  ...(typeof Intl.supportedValuesOf === 'function'
    ? Intl.supportedValuesOf('timeZone')
    : ['Asia/Kolkata', 'America/New_York', 'Europe/London']),
];

const SettingsPage = () => {
  const { enqueueSnackbar } = useSnackbar();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: yupResolver(settingsSchema),
    defaultValues: settingsDefaultValues,
  });

  useEffect(() => {
    let cancelled = false;
    settingsService
      .get()
      .then((res) => {
        if (!cancelled) reset(res.data.settings);
      })
      .catch((err) => {
        if (!cancelled) setError(err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reset]);

  const submit = async (values) => {
    try {
      const res = await settingsService.update(values);
      reset(res.data.settings);
      enqueueSnackbar('Settings saved', { variant: 'success' });
    } catch (err) {
      enqueueSnackbar(err.message || 'Could not save settings', { variant: 'error' });
    }
  };

  const timezoneOptions = useMemo(() => TIMEZONES, []);

  if (loading) return <LoadingSpinner label="Loading settings..." />;

  if (error) {
    return <Alert severity="error">Could not load settings: {error.message || 'Something went wrong.'}</Alert>;
  }

  return (
    <Stack spacing={3} sx={{ }}>
      <Box>
        <Typography variant="h5" fontWeight={700}>
          Settings
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Detection thresholds and timezone for your company - these take effect immediately for new telemetry.
        </Typography>
      </Box>

      <Stack component="form" spacing={3} onSubmit={handleSubmit(submit)} noValidate>
        <Stack spacing={2}>
          <Typography variant="subtitle1" fontWeight={700}>
            Fuel monitoring
          </Typography>
          <TextField
            label="Fuel event threshold (%)"
            type="number"
            helperText={errors.fuelEventThresholdPercent?.message || 'A reading change of at least this much is logged as a refuel/drop event (1-50).'}
            error={!!errors.fuelEventThresholdPercent}
            fullWidth
            {...register('fuelEventThresholdPercent')}
          />
        </Stack>

        <Divider />

        <Stack spacing={2}>
          <Typography variant="subtitle1" fontWeight={700}>
            Theft detection
          </Typography>
          <TextField
            label="High severity drop threshold (%)"
            type="number"
            helperText={errors.theftHighSeverityDropPercent?.message || 'A stationary drop at or above this percent is flagged high severity (1-100).'}
            error={!!errors.theftHighSeverityDropPercent}
            fullWidth
            {...register('theftHighSeverityDropPercent')}
          />
          <TextField
            label="Stationary distance threshold (km)"
            type="number"
            helperText={errors.theftStationaryDistanceKm?.message || 'Movement below this distance during a drop counts as stationary (0-10, allows for GPS jitter).'}
            error={!!errors.theftStationaryDistanceKm}
            fullWidth
            {...register('theftStationaryDistanceKm')}
          />
          <TextField
            label="Stationary speed threshold (km/h)"
            type="number"
            helperText={errors.theftStationarySpeedKmh?.message || 'Fallback when odometer data is missing - peak speed below this counts as stationary (0-50).'}
            error={!!errors.theftStationarySpeedKmh}
            fullWidth
            {...register('theftStationarySpeedKmh')}
          />
        </Stack>

        <Divider />

        <Stack spacing={2}>
          <Typography variant="subtitle1" fontWeight={700}>
            Regional
          </Typography>
          <Controller
            name="timezone"
            control={control}
            render={({ field }) => (
              <TextField {...field} select label="Timezone" fullWidth error={!!errors.timezone} helperText={errors.timezone?.message}>
                {timezoneOptions.map((tz) => (
                  <MenuItem key={tz} value={tz}>
                    {tz}
                  </MenuItem>
                ))}
              </TextField>
            )}
          />
        </Stack>

        <Box>
          <Button
            type="submit"
            variant="contained"
            disabled={isSubmitting || !isDirty}
            startIcon={isSubmitting ? <CircularProgress size={16} color="inherit" /> : null}
          >
            Save changes
          </Button>
        </Box>
      </Stack>
    </Stack>
  );
};

export default SettingsPage;
