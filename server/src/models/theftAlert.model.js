const mongoose = require('mongoose');
const {
  THEFT_ALERT_SEVERITY_VALUES,
  THEFT_ALERT_STATUS_VALUES,
  THEFT_ALERT_STATUSES,
} = require('../constants/theftAlert');

const theftAlertSchema = new mongoose.Schema(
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
    fuelEvent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FuelEvent',
      required: true,
    },
    severity: {
      type: String,
      enum: THEFT_ALERT_SEVERITY_VALUES,
      required: true,
    },
    status: {
      type: String,
      enum: THEFT_ALERT_STATUS_VALUES,
      default: THEFT_ALERT_STATUSES.OPEN,
    },
    dropPercent: {
      type: Number,
      required: true,
    },
    dropLiters: {
      type: Number,
      required: true,
    },
    distanceKm: {
      type: Number,
      default: null,
    },
    wasStationary: {
      type: Boolean,
      default: null,
    },
    windowStart: {
      type: Date,
      required: true,
    },
    windowEnd: {
      type: Date,
      required: true,
    },
    detectedAt: {
      type: Date,
      default: Date.now,
    },
    acknowledgedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    acknowledgedAt: {
      type: Date,
      default: null,
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    resolutionNotes: {
      type: String,
      trim: true,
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

theftAlertSchema.index({ vehicle: 1, detectedAt: -1 });
theftAlertSchema.index({ company: 1, detectedAt: -1 });
theftAlertSchema.index({ status: 1 });
theftAlertSchema.index({ severity: 1 });

module.exports = mongoose.model('TheftAlert', theftAlertSchema);
