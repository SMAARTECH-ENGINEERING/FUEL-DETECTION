import * as yup from 'yup';
import { FUEL_TYPE_VALUES } from '@/constants/fuelType';
import { OPERATIONAL_STATUS_VALUES } from '@/constants/vehicleStatus';

const currentYear = new Date().getFullYear();
// Mirrors server/src/validators/vehicle.validator.js's vinPattern exactly (standard 17-char VIN, excludes I/O/Q).
const VIN_PATTERN = /^[A-HJ-NPR-Z0-9]{17}$/;

const vinField = yup
  .string()
  .trim()
  .transform((value) => (value ? value.toUpperCase() : value))
  .nullable()
  .notRequired()
  .test('vin-format', 'VIN must be exactly 17 characters (letters/numbers, no I, O, or Q)', (value) => !value || VIN_PATTERN.test(value));

const baseFields = {
  registrationNumber: yup
    .string()
    .trim()
    .transform((value) => (value ? value.toUpperCase() : value))
    .min(2)
    .max(20)
    .required('Registration number is required'),
  vin: vinField,
  make: yup.string().trim().min(1).max(50).required('Make is required'),
  model: yup.string().trim().min(1).max(50).required('Model is required'),
  year: yup
    .number()
    .typeError('Enter a valid year')
    .integer()
    .min(1980)
    .max(currentYear + 1)
    .required('Year is required'),
  color: yup.string().trim().max(30).nullable().notRequired(),
  fuelType: yup.string().oneOf(FUEL_TYPE_VALUES, 'Select a fuel type').required('Fuel type is required'),
  fuelTankCapacity: yup.number().typeError('Enter a valid capacity').positive().required('Fuel tank capacity is required'),
  odometerReading: yup.number().typeError('Enter a valid odometer reading').min(0).nullable().notRequired(),
  purchaseDate: yup.date().typeError('Enter a valid date').nullable(),
  insuranceExpiry: yup.date().typeError('Enter a valid date').nullable(),
  registrationExpiry: yup.date().typeError('Enter a valid date').nullable(),
};

export const createVehicleSchema = yup.object(baseFields);

export const editVehicleSchema = yup.object({
  ...baseFields,
  status: yup.string().oneOf(OPERATIONAL_STATUS_VALUES).required(),
});

export const vehicleDefaultValues = {
  registrationNumber: '',
  vin: '',
  make: '',
  model: '',
  year: currentYear,
  color: '',
  fuelType: '',
  fuelTankCapacity: '',
  odometerReading: 0,
  purchaseDate: null,
  insuranceExpiry: null,
  registrationExpiry: null,
  status: 'active',
};
