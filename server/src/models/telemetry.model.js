const mongoose = require('mongoose');
const { ENGINE_STATUS_VALUES } = require('../constants/engineStatus');

const locationSchema = new mongoose.Schema(
  {
    lat: { type: Number, required: true, min: -90, max: 90 },
    lng: { type: Number, required: true, min: -180, max: 180 },
  },
  { _id: false }
);

const telemetrySchema = new mongoose.Schema(
  {
    device: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Device',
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
    timestamp: {
      type: Date,
      required: true,
    },
    receivedAt: {
      type: Date,
      default: Date.now,
    },
    location: {
      type: locationSchema,
      default: null,
    },
    speed: {
      type: Number,
      min: 0,
    },
    heading: {
      type: Number,
      min: 0,
      max: 360,
    },
    altitude: {
      type: Number,
    },
    fuelLevel: {
      type: Number,
      min: 0,
      max: 100,
    },
    odometer: {
      type: Number,
      min: 0,
    },
    // No `default: null` here — Mongoose's enum validator can reject an
    // explicit null unless null is itself listed in `enum`. Leaving the
    // field genuinely unset when not reported sidesteps that entirely.
    engineStatus: {
      type: String,
      enum: ENGINE_STATUS_VALUES,
    },
    batteryLevel: {
      type: Number,
      min: 0,
      max: 100,
    },
    rawPayload: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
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

telemetrySchema.index({ vehicle: 1, timestamp: -1 });
telemetrySchema.index({ company: 1, timestamp: -1 });
telemetrySchema.index({ device: 1, timestamp: -1 });

module.exports = mongoose.model('Telemetry', telemetrySchema);
