const mongoose = require('mongoose');
const { GEOFENCE_EVENT_TYPE_VALUES } = require('../constants/geofence');

const locationSchema = new mongoose.Schema(
  {
    lat: { type: Number, required: true, min: -90, max: 90 },
    lng: { type: Number, required: true, min: -180, max: 180 },
  },
  { _id: false }
);

const geofenceEventSchema = new mongoose.Schema(
  {
    geofence: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Geofence',
      required: true,
    },
    vehicle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vehicle',
      required: true,
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
    },
    eventType: {
      type: String,
      enum: GEOFENCE_EVENT_TYPE_VALUES,
      required: true,
    },
    location: {
      type: locationSchema,
      required: true,
    },
    timestamp: {
      type: Date,
      required: true,
    },
    detectedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// The query the state-inference logic and the crossing-history views both
// need: "the latest event for this (geofence, vehicle) pair".
geofenceEventSchema.index({ geofence: 1, vehicle: 1, timestamp: -1 });
geofenceEventSchema.index({ vehicle: 1, timestamp: -1 });
geofenceEventSchema.index({ company: 1, timestamp: -1 });

module.exports = mongoose.model('GeofenceEvent', geofenceEventSchema);
