import * as yup from 'yup';
import { DRIVER_STATUS_VALUES } from '@/constants/driverStatus';

const addressSchema = yup.object({
  street: yup.string().trim().max(200).nullable().notRequired(),
  city: yup.string().trim().max(100).nullable().notRequired(),
  state: yup.string().trim().max(100).nullable().notRequired(),
  country: yup.string().trim().max(100).nullable().notRequired(),
  postalCode: yup.string().trim().max(20).nullable().notRequired(),
});

const emergencyContactSchema = yup.object({
  name: yup.string().trim().max(100).nullable().notRequired(),
  phone: yup.string().trim().max(20).nullable().notRequired(),
});

// Mirrors server/src/validators/driver.validator.js.
export const createDriverSchema = yup.object({
  userId: yup.string().required('Select a driver account'),
  licenseNumber: yup.string().trim().min(2).max(50).required('License number is required'),
  licenseClass: yup.string().trim().max(20).nullable().notRequired(),
  licenseExpiry: yup.date().typeError('Enter a valid date').required('License expiry date is required'),
  dateOfBirth: yup.date().typeError('Enter a valid date').max(new Date(), 'Date of birth must be in the past').nullable(),
  address: addressSchema,
  emergencyContact: emergencyContactSchema,
});

export const editDriverSchema = yup.object({
  licenseNumber: yup.string().trim().min(2).max(50).required('License number is required'),
  licenseClass: yup.string().trim().max(20).nullable().notRequired(),
  licenseExpiry: yup.date().typeError('Enter a valid date').required('License expiry date is required'),
  dateOfBirth: yup.date().typeError('Enter a valid date').max(new Date(), 'Date of birth must be in the past').nullable(),
  address: addressSchema,
  emergencyContact: emergencyContactSchema,
  status: yup.string().oneOf(DRIVER_STATUS_VALUES).required(),
});

export const driverDefaultValues = {
  userId: '',
  licenseNumber: '',
  licenseClass: '',
  licenseExpiry: null,
  dateOfBirth: null,
  address: { street: '', city: '', state: '', country: '', postalCode: '' },
  emergencyContact: { name: '', phone: '' },
  status: 'active',
};
