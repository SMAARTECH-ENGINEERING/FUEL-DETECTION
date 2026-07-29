const mongoose = require('mongoose');
const { TRIP_STATUS_VALUES, TRIP_STATUSES } = require('../constants/tripManagement');

const locationSchema = new mongoose.Schema(
  {
    lat: { type: Number, required: true, min: -90, max: 90 },
    lng: { type: Number, required: true, min: -180, max: 180 },
  },
  { _id: false }
);

const tripSchema = new mongoose.Schema(
  {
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
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Driver',
      default: null,
    },
    status: {
      type: String,
      enum: TRIP_STATUS_VALUES,
      default: TRIP_STATUSES.IN_PROGRESS,
    },
    startTime: {
      type: Date,
      required: true,
    },
    endTime: {
      type: Date,
      default: null,
    },
    startLocation: {
      type: locationSchema,
      required: true,
    },
    endLocation: {
      type: locationSchema,
      default: null,
    },
    startOdometer: {
      type: Number,
      default: null,
    },
    endOdometer: {
      type: Number,
      default: null,
    },
    // Internal detection state, not really "trip data" — kept on the same
    // document rather than a separate collection since it's 1:1 and always
    // read/written together with the trip itself.
    lastMovementAt: {
      type: Date,
      required: true,
    },
    lastMovementLocation: {
      type: locationSchema,
      required: true,
    },
    lastMovementOdometer: {
      type: Number,
      default: null,
    },
    distanceKm: {
      type: Number,
      default: null,
    },
    maxSpeed: {
      type: Number,
      default: null,
    },
    avgSpeed: {
      type: Number,
      default: null,
    },
    durationSeconds: {
      type: Number,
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

tripSchema.index({ vehicle: 1, startTime: -1 });
tripSchema.index({ company: 1, startTime: -1 });
tripSchema.index({ driver: 1, startTime: -1 });
tripSchema.index({ status: 1 });

module.exports = mongoose.model('Trip', tripSchema);
