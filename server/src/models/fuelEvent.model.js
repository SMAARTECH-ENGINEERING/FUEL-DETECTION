const mongoose = require('mongoose');
const { FUEL_EVENT_TYPE_VALUES } = require('../constants/fuelMonitoring');

const fuelEventSchema = new mongoose.Schema(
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
    type: {
      type: String,
      enum: FUEL_EVENT_TYPE_VALUES,
      required: true,
    },
    previousLevel: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    currentLevel: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    changePercent: {
      type: Number,
      required: true,
    },
    changeLiters: {
      type: Number,
      required: true,
    },
    previousTimestamp: {
      type: Date,
      required: true,
    },
    currentTimestamp: {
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

fuelEventSchema.index({ vehicle: 1, currentTimestamp: -1 });
fuelEventSchema.index({ company: 1, currentTimestamp: -1 });
fuelEventSchema.index({ type: 1 });

module.exports = mongoose.model('FuelEvent', fuelEventSchema);
