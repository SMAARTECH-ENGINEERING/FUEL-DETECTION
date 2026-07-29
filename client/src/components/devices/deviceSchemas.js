import * as yup from 'yup';
import { DEVICE_TYPE_VALUES } from '@/constants/deviceType';
import { OPERATIONAL_STATUS_VALUES } from '@/constants/deviceStatus';

// Mirrors server/src/validators/device.validator.js's imeiPattern exactly.
const IMEI_PATTERN = /^\d{15}$/;

const baseFields = {
  deviceType: yup.string().oneOf(DEVICE_TYPE_VALUES, 'Select a device type').required('Device type is required'),
  serialNumber: yup.string().trim().min(2).max(50).required('Serial number is required'),
  imei: yup
    .string()
    .trim()
    .nullable()
    .notRequired()
    .test('imei-format', 'IMEI must be exactly 15 digits', (value) => !value || IMEI_PATTERN.test(value)),
  simNumber: yup.string().trim().max(30).nullable().notRequired(),
  manufacturer: yup.string().trim().max(100).nullable().notRequired(),
  model: yup.string().trim().max(100).nullable().notRequired(),
  firmwareVersion: yup.string().trim().max(30).nullable().notRequired(),
};

export const createDeviceSchema = yup.object(baseFields);

export const editDeviceSchema = yup.object({
  ...baseFields,
  status: yup.string().oneOf(OPERATIONAL_STATUS_VALUES).required(),
});

export const deviceDefaultValues = {
  deviceType: '',
  serialNumber: '',
  imei: '',
  simNumber: '',
  manufacturer: '',
  model: '',
  firmwareVersion: '',
  status: 'active',
};
