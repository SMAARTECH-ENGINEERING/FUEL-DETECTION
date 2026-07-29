const mongoose = require('mongoose');
const {
  GEOFENCE_TYPE_VALUES,
  GEOFENCE_APPLIES_TO_VALUES,
  GEOFENCE_APPLIES_TO,
  GEOFENCE_ALERT_ON_VALUES,
  GEOFENCE_ALERT_ON,
  GEOFENCE_STATUS_VALUES,
  GEOFENCE_STATUSES,
} = require('../constants/geofence');

const pointSchema = new mongoose.Schema(
  {
    lat: { type: Number, required: true, min: -90, max: 90 },
    lng: { type: Number, required: true, min: -180, max: 180 },
  },
  { _id: false }
);

const geofenceSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
    },
    name: {
      type: String,
      required: [true, 'Geofence name is required'],
      trim: true,
      maxlength: 100,
    },
    type: {
      type: String,
      enum: GEOFENCE_TYPE_VALUES,
      required: true,
    },
    center: {
      type: pointSchema,
      default: null,
    },
    radiusKm: {
      type: Number,
      min: 0,
      default: null,
    },
    polygon: {
      type: [pointSchema],
      default: undefined,
    },
    appliesTo: {
      type: String,
      enum: GEOFENCE_APPLIES_TO_VALUES,
      default: GEOFENCE_APPLIES_TO.ALL_VEHICLES,
    },
    vehicles: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle' }],
      default: undefined,
    },
    alertOn: {
      type: String,
      enum: GEOFENCE_ALERT_ON_VALUES,
      default: GEOFENCE_ALERT_ON.BOTH,
    },
    status: {
      type: String,
      enum: GEOFENCE_STATUS_VALUES,
      default: GEOFENCE_STATUSES.ACTIVE,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

geofenceSchema.index({ company: 1 });
geofenceSchema.index({ status: 1 });
geofenceSchema.index({ vehicles: 1 });

module.exports = mongoose.model('Geofence', geofenceSchema);
