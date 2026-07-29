import * as yup from 'yup';

// Mirrors server/src/validators/settings.validator.js's ranges exactly.
export const settingsSchema = yup.object({
  fuelEventThresholdPercent: yup.number().typeError('Enter a number').min(1).max(50).required(),
  theftHighSeverityDropPercent: yup.number().typeError('Enter a number').min(1).max(100).required(),
  theftStationaryDistanceKm: yup.number().typeError('Enter a number').min(0).max(10).required(),
  theftStationarySpeedKmh: yup.number().typeError('Enter a number').min(0).max(50).required(),
  timezone: yup.string().required('Select a timezone'),
});

export const settingsDefaultValues = {
  fuelEventThresholdPercent: 5,
  theftHighSeverityDropPercent: 15,
  theftStationaryDistanceKm: 0.5,
  theftStationarySpeedKmh: 3,
  timezone: 'UTC',
};
