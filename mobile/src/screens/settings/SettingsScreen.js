import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { useDispatch, useSelector } from 'react-redux';
import { ActivityIndicator, Button, Divider, HelperText, SegmentedButtons, Switch, Text, TextInput } from 'react-native-paper';

import * as settingsApi from '../../api/settingsApi';
import { updatePreferences } from '../../redux/slices/settingsSlice';
import useCompanyScope from '../../hooks/useCompanyScope';
import CompanyPicker from '../../components/CompanyPicker';
import { ROLES } from '../../constants/roles';
import {
  FUEL_EVENT_THRESHOLD_RULES,
  STATIONARY_DISTANCE_RULES,
  STATIONARY_SPEED_RULES,
  THEFT_SEVERITY_THRESHOLD_RULES,
  TIMEZONE_RULES,
} from '../../validations/settingsValidation';

export default function SettingsScreen() {
  const dispatch = useDispatch();
  const role = useSelector((state) => state.auth.role);
  const theme = useSelector((state) => state.settings.theme);
  const units = useSelector((state) => state.settings.units);
  const notificationsEnabled = useSelector((state) => state.settings.notificationsEnabled);

  const canManageThresholds = [ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN].includes(role);
  const { isSuperAdmin, isReady, params: companyParams } = useCompanyScope();

  const [thresholds, setThresholds] = useState({ status: 'idle', data: null, error: null });
  const [submitStatus, setSubmitStatus] = useState('idle'); // idle | loading | error
  const [submitError, setSubmitError] = useState(null);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      fuelEventThresholdPercent: '',
      theftHighSeverityDropPercent: '',
      theftStationaryDistanceKm: '',
      theftStationarySpeedKmh: '',
      timezone: '',
    },
  });

  const loadThresholds = useCallback(() => {
    if (!canManageThresholds || !isReady) return;
    setThresholds({ status: 'loading', data: null, error: null });
    settingsApi
      .getSettings(companyParams)
      .then((data) => {
        setThresholds({ status: 'succeeded', data, error: null });
        reset({
          fuelEventThresholdPercent: String(data.fuelEventThresholdPercent),
          theftHighSeverityDropPercent: String(data.theftHighSeverityDropPercent),
          theftStationaryDistanceKm: String(data.theftStationaryDistanceKm),
          theftStationarySpeedKmh: String(data.theftStationarySpeedKmh),
          timezone: data.timezone,
        });
      })
      .catch((err) => setThresholds({ status: 'error', data: null, error: err.message }));
  }, [canManageThresholds, isReady, companyParams, reset]);

  useEffect(() => {
    loadThresholds();
  }, [loadThresholds]);

  const onSubmitThresholds = async (values) => {
    setSubmitStatus('loading');
    setSubmitError(null);
    try {
      const data = await settingsApi.updateSettings(companyParams, {
        fuelEventThresholdPercent: Number(values.fuelEventThresholdPercent),
        theftHighSeverityDropPercent: Number(values.theftHighSeverityDropPercent),
        theftStationaryDistanceKm: Number(values.theftStationaryDistanceKm),
        theftStationarySpeedKmh: Number(values.theftStationarySpeedKmh),
        timezone: values.timezone,
      });
      setThresholds({ status: 'succeeded', data, error: null });
      setSubmitStatus('idle');
    } catch (err) {
      setSubmitStatus('error');
      setSubmitError(err.message);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text variant="titleMedium" style={styles.sectionTitle}>
        Appearance
      </Text>
      <Text variant="bodySmall" style={styles.label}>
        Theme
      </Text>
      <SegmentedButtons
        value={theme}
        onValueChange={(value) => dispatch(updatePreferences({ theme: value }))}
        buttons={[
          { value: 'system', label: 'System' },
          { value: 'light', label: 'Light' },
          { value: 'dark', label: 'Dark' },
        ]}
        style={styles.segmented}
      />

      <Text variant="bodySmall" style={styles.label}>
        Units
      </Text>
      <SegmentedButtons
        value={units}
        onValueChange={(value) => dispatch(updatePreferences({ units: value }))}
        buttons={[
          { value: 'metric', label: 'Metric (km, L)' },
          { value: 'imperial', label: 'Imperial (mi, gal)' },
        ]}
        style={styles.segmented}
      />
      <HelperText type="info" visible>
        Applies to distance, speed, and fuel volume shown across the app. Data-entry fields (e.g. odometer, tank
        capacity) always stay in km/liters, matching how the backend stores them.
      </HelperText>

      <Divider style={styles.divider} />

      <Text variant="titleMedium" style={styles.sectionTitle}>
        Notifications
      </Text>
      <View style={styles.switchRow}>
        <View style={styles.switchLabel}>
          <Text variant="bodyMedium">Notification banners</Text>
          <Text variant="bodySmall" style={styles.hint}>
            Local banners for live alerts while the app is open. Turning this off doesn't affect the in-app
            Notifications list or its unread badge.
          </Text>
        </View>
        <Switch value={notificationsEnabled} onValueChange={(value) => dispatch(updatePreferences({ notificationsEnabled: value }))} />
      </View>

      <HelperText type="info" visible>
        Language isn't available yet — the app doesn't have translations for any language but English.
      </HelperText>

      {canManageThresholds ? (
        <>
          <Divider style={styles.divider} />
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Fuel &amp; Theft Detection Thresholds
          </Text>
          <Text variant="bodySmall" style={styles.hint}>
            Company-wide sensitivity for fuel event and theft detection. Changes affect future detections only, not
            past alerts.
          </Text>

          {isSuperAdmin && !isReady ? (
            <View style={styles.companyPickerWrap}>
              <CompanyPicker />
            </View>
          ) : thresholds.status === 'loading' ? (
            <ActivityIndicator style={styles.loader} />
          ) : thresholds.status === 'error' ? (
            <>
              <Text style={styles.errorText}>{thresholds.error}</Text>
              <Button mode="contained" onPress={loadThresholds}>
                Retry
              </Button>
            </>
          ) : thresholds.status === 'succeeded' ? (
            <View style={styles.thresholdsForm}>
              <Controller
                control={control}
                name="fuelEventThresholdPercent"
                rules={FUEL_EVENT_THRESHOLD_RULES}
                render={({ field: { value, onChange, onBlur } }) => (
                  <>
                    <TextInput label="Fuel Event Threshold (%)" value={value} onChangeText={onChange} onBlur={onBlur} keyboardType="decimal-pad" error={!!errors.fuelEventThresholdPercent} />
                    <HelperText type="error" visible={!!errors.fuelEventThresholdPercent}>
                      {errors.fuelEventThresholdPercent?.message}
                    </HelperText>
                  </>
                )}
              />
              <Controller
                control={control}
                name="theftHighSeverityDropPercent"
                rules={THEFT_SEVERITY_THRESHOLD_RULES}
                render={({ field: { value, onChange, onBlur } }) => (
                  <>
                    <TextInput label="High-Severity Drop (%)" value={value} onChangeText={onChange} onBlur={onBlur} keyboardType="decimal-pad" error={!!errors.theftHighSeverityDropPercent} />
                    <HelperText type="error" visible={!!errors.theftHighSeverityDropPercent}>
                      {errors.theftHighSeverityDropPercent?.message}
                    </HelperText>
                  </>
                )}
              />
              <Controller
                control={control}
                name="theftStationaryDistanceKm"
                rules={STATIONARY_DISTANCE_RULES}
                render={({ field: { value, onChange, onBlur } }) => (
                  <>
                    <TextInput label="Stationary Distance Threshold (km)" value={value} onChangeText={onChange} onBlur={onBlur} keyboardType="decimal-pad" error={!!errors.theftStationaryDistanceKm} />
                    <HelperText type="error" visible={!!errors.theftStationaryDistanceKm}>
                      {errors.theftStationaryDistanceKm?.message}
                    </HelperText>
                  </>
                )}
              />
              <Controller
                control={control}
                name="theftStationarySpeedKmh"
                rules={STATIONARY_SPEED_RULES}
                render={({ field: { value, onChange, onBlur } }) => (
                  <>
                    <TextInput label="Stationary Speed Threshold (km/h)" value={value} onChangeText={onChange} onBlur={onBlur} keyboardType="decimal-pad" error={!!errors.theftStationarySpeedKmh} />
                    <HelperText type="error" visible={!!errors.theftStationarySpeedKmh}>
                      {errors.theftStationarySpeedKmh?.message}
                    </HelperText>
                  </>
                )}
              />
              <Controller
                control={control}
                name="timezone"
                rules={TIMEZONE_RULES}
                render={({ field: { value, onChange, onBlur } }) => (
                  <>
                    <TextInput label="Timezone (IANA, e.g. Asia/Kolkata)" value={value} onChangeText={onChange} onBlur={onBlur} autoCapitalize="none" error={!!errors.timezone} />
                    <HelperText type="error" visible={!!errors.timezone}>
                      {errors.timezone?.message}
                    </HelperText>
                  </>
                )}
              />

              <HelperText type="error" visible={submitStatus === 'error'}>
                {submitError}
              </HelperText>

              <Button mode="contained" onPress={handleSubmit(onSubmitThresholds)} loading={submitStatus === 'loading'} disabled={submitStatus === 'loading'} style={styles.submitButton}>
                Save Thresholds
              </Button>
            </View>
          ) : null}
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingBottom: 40,
  },
  sectionTitle: {
    marginBottom: 4,
  },
  label: {
    opacity: 0.6,
    marginTop: 12,
    marginBottom: 6,
  },
  segmented: {
    marginBottom: 4,
  },
  divider: {
    marginVertical: 20,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  switchLabel: {
    flex: 1,
  },
  hint: {
    opacity: 0.6,
    marginTop: 4,
    marginBottom: 12,
  },
  companyPickerWrap: {
    marginTop: 8,
  },
  loader: {
    marginTop: 16,
  },
  errorText: {
    color: '#D32F2F',
    marginBottom: 12,
  },
  thresholdsForm: {
    marginTop: 8,
  },
  submitButton: {
    marginTop: 8,
  },
});
