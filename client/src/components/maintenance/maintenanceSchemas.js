import * as yup from 'yup';
import { MAINTENANCE_TYPE_VALUES } from '@/constants/maintenance';

const numberOrNull = yup
  .number()
  .transform((value, original) => (original === '' || original === null ? null : value))
  .nullable()
  .notRequired();

const INTERVAL_MESSAGE = 'Set at least one of interval (km) or interval (days)';
const BASELINE_MESSAGE = 'A baseline odometer and baseline date must be set together';

export const createScheduleSchema = yup
  .object({
    vehicle: yup.string().required('Select a vehicle'),
    type: yup.string().oneOf(MAINTENANCE_TYPE_VALUES).required('Select a service type'),
    intervalKm: numberOrNull.positive('Must be positive'),
    intervalDays: numberOrNull.positive('Must be positive'),
    lastServiceOdometer: numberOrNull.min(0),
    lastServiceDate: yup.date().typeError('Enter a valid date').nullable(),
    notes: yup.string().trim().max(500).nullable().notRequired(),
  })
  .test('interval-required', INTERVAL_MESSAGE, function test(value) {
    if (value.intervalKm || value.intervalDays) return true;
    return this.createError({ path: 'intervalDays', message: INTERVAL_MESSAGE });
  })
  .test('baseline-together', BASELINE_MESSAGE, function test(value) {
    if (!!value.lastServiceOdometer === !!value.lastServiceDate) return true;
    return this.createError({ path: 'lastServiceDate', message: BASELINE_MESSAGE });
  });

export const editScheduleSchema = yup.object({
  type: yup.string().oneOf(MAINTENANCE_TYPE_VALUES).required('Select a service type'),
  intervalKm: numberOrNull.positive('Must be positive'),
  intervalDays: numberOrNull.positive('Must be positive'),
  notes: yup.string().trim().max(500).nullable().notRequired(),
}).test('interval-required', INTERVAL_MESSAGE, function test(value) {
  if (value.intervalKm || value.intervalDays) return true;
  return this.createError({ path: 'intervalDays', message: INTERVAL_MESSAGE });
});

export const scheduleDefaultValues = {
  vehicle: '',
  type: '',
  intervalKm: '',
  intervalDays: '',
  lastServiceOdometer: '',
  lastServiceDate: null,
  notes: '',
};

export const recordSchema = yup.object({
  vehicle: yup.string().required('Select a vehicle'),
  schedule: yup.string().nullable().notRequired(),
  type: yup.string().oneOf(MAINTENANCE_TYPE_VALUES).required('Select a service type'),
  serviceDate: yup.date().typeError('Enter a valid date').required('Service date is required'),
  odometerAtService: yup.number().typeError('Enter a valid odometer reading').min(0).required('Odometer reading is required'),
  cost: numberOrNull.min(0),
  vendor: yup.string().trim().max(150).nullable().notRequired(),
  notes: yup.string().trim().max(500).nullable().notRequired(),
});

export const recordDefaultValues = {
  vehicle: '',
  schedule: '',
  type: '',
  serviceDate: null,
  odometerAtService: '',
  cost: '',
  vendor: '',
  notes: '',
};
