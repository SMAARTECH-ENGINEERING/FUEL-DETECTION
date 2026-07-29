const mongoose = require('mongoose');
const { VEHICLE_STATUS_VALUES, VEHICLE_STATUSES } = require('../constants/vehicleStatus');
const { FUEL_TYPE_VALUES } = require('../constants/fuelType');

const currentYear = new Date().getFullYear();

const vehicleSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
    },
    registrationNumber: {
      type: String,
      required: [true, 'Registration number is required'],
      trim: true,
      uppercase: true,
    },
    vin: {
      type: String,
      trim: true,
      uppercase: true,
      default: null,
    },
    make: {
      type: String,
      required: [true, 'Make is required'],
      trim: true,
    },
    model: {
      type: String,
      required: [true, 'Model is required'],
      trim: true,
    },
    year: {
      type: Number,
      required: [true, 'Year is required'],
      min: 1980,
      max: currentYear + 1,
    },
    color: {
      type: String,
      trim: true,
      default: null,
    },
    fuelType: {
      type: String,
      enum: FUEL_TYPE_VALUES,
      required: [true, 'Fuel type is required'],
    },
    fuelTankCapacity: {
      type: Number,
      required: [true, 'Fuel tank capacity is required'],
      min: 0,
    },
    odometerReading: {
      type: Number,
      min: 0,
      default: 0,
    },
    assignedDriver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Driver',
      default: null,
    },
    status: {
      type: String,
      enum: VEHICLE_STATUS_VALUES,
      default: VEHICLE_STATUSES.ACTIVE,
    },
    purchaseDate: {
      type: Date,
      default: null,
    },
    insuranceExpiry: {
      type: Date,
      default: null,
    },
    registrationExpiry: {
      type: Date,
      default: null,
    },
    photoUrl: {
      type: String,
      default: null,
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

vehicleSchema.index({ registrationNumber: 1 }, { unique: true });
// A plain `sparse` index only excludes documents missing the field entirely —
// since vin defaults to explicit `null` (not absent), sparse alone would still
// collide on every null. A partial index scoped to actual string values fixes it.
vehicleSchema.index({ vin: 1 }, { unique: true, partialFilterExpression: { vin: { $type: 'string' } } });
vehicleSchema.index({ company: 1 });
vehicleSchema.index({ status: 1 });
vehicleSchema.index({ assignedDriver: 1 });

module.exports = mongoose.model('Vehicle', vehicleSchema);
