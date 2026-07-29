import * as yup from 'yup';
import { GEOFENCE_TYPES, GEOFENCE_TYPE_VALUES, GEOFENCE_APPLIES_TO, GEOFENCE_APPLIES_TO_VALUES, GEOFENCE_ALERT_ON_VALUES } from '@/constants/geofence';

const pointShape = yup.object({
  lat: yup.number().min(-90).max(90).required(),
  lng: yup.number().min(-180).max(180).required(),
});

export const geofenceSchema = yup.object({
  name: yup.string().trim().min(2).max(100).required('Name is required'),
  type: yup.string().oneOf(GEOFENCE_TYPE_VALUES).required('Select a zone shape'),
  center: pointShape.when('type', {
    is: GEOFENCE_TYPES.CIRCLE,
    then: (schema) => schema.required('Click the map to place the center'),
    otherwise: (schema) => schema.nullable().notRequired(),
  }),
  radiusKm: yup.number().when('type', {
    is: GEOFENCE_TYPES.CIRCLE,
    then: (schema) => schema.typeError('Enter a valid radius').positive().required('Radius is required'),
    otherwise: (schema) => schema.nullable().notRequired(),
  }),
  polygon: yup
    .array()
    .of(pointShape)
    .when('type', {
      is: GEOFENCE_TYPES.POLYGON,
      then: (schema) => schema.min(3, 'Click the map to place at least 3 points').required(),
      otherwise: (schema) => schema.nullable().notRequired(),
    }),
  appliesTo: yup.string().oneOf(GEOFENCE_APPLIES_TO_VALUES).required(),
  vehicles: yup
    .array()
    .of(yup.string())
    .when('appliesTo', {
      is: GEOFENCE_APPLIES_TO.SPECIFIC_VEHICLES,
      then: (schema) => schema.min(1, 'Select at least one vehicle').required(),
      otherwise: (schema) => schema.nullable().notRequired(),
    }),
  alertOn: yup.string().oneOf(GEOFENCE_ALERT_ON_VALUES).required(),
});

export const geofenceDefaultValues = {
  name: '',
  type: GEOFENCE_TYPES.CIRCLE,
  center: null,
  radiusKm: '',
  polygon: [],
  appliesTo: GEOFENCE_APPLIES_TO.ALL_VEHICLES,
  vehicles: [],
  alertOn: 'both',
};
